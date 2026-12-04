import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { BENCHMARKS, defaultBenchmarkFor } from '../lib/benchmarks'
import { addDaysISO, startOfWeekISO, todayISO } from '../lib/date'
import { saveProfile, saveTeamSnapshot } from '../lib/repo'
import { buildPlayerShareFile, generatePlayerCode, parseTeamShareFile, percentileIn, recentAverage, SHARE_WEEKS } from '../lib/share'
import { downloadTextFile, readFileAsText } from '../lib/utils'
import { fetchTeam, uploadPlayerSummary } from '../lib/sync'
import { Badge, Button, Card, CardHeader, PageHeader, ProgressBar, Select } from '../components/ui'

function CompareRow({ label, mine, team, bench, unit }: { label: string; mine: number; team?: number; bench: number; unit: string }) {
  const max = Math.max(mine, team ?? 0, bench, 1)
  const rows = [
    { name: '나', value: mine, color: 'bg-emerald-600' },
    ...(team !== undefined ? [{ name: '우리 팀 평균', value: team, color: 'bg-sky-500' }] : []),
    { name: '기준', value: bench, color: 'bg-slate-400' },
  ]
  return (
    <div>
      <p className="text-sm font-semibold text-slate-800">{label}</p>
      <div className="mt-2 space-y-1.5">
        {rows.map((row) => (
          <div key={row.name} className="grid grid-cols-[5.5rem_1fr_4.5rem] items-center gap-2 text-xs">
            <span className="text-slate-600">{row.name}</span>
            <ProgressBar value={(row.value / max) * 100} color={row.color} />
            <span className="text-right font-semibold text-slate-900">
              {row.value.toLocaleString()}
              {unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ComparePage() {
  const logs = useLiveQuery(() => db.logs.toArray(), []) ?? []
  const profile = useLiveQuery(() => db.profile.get('me'), [])
  const team = useLiveQuery(() => db.teamSnapshot.get('team'), [])
  const [benchId, setBenchId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const bench = BENCHMARKS.find((item) => item.id === benchId) ?? defaultBenchmarkFor(profile?.ageGroup)
  // 비교는 '지난 4주(완료된 주)' 평균으로 한다.
  const mine = buildPlayerShareFile(logs, { playerCode: profile?.playerCode ?? 'P-XXXX' })
  const myMinutes = recentAverage(mine.weeks, 'minutes')
  const myLoad = recentAverage(mine.weeks, 'load')
  const mySessions = recentAverage(mine.weeks, 'sessions')
  const teamAvg = team?.data.averages
  const percentile = team ? percentileIn(team.data.loadDistribution, Math.round(myLoad / 100) * 100) : null

  const exportSummary = async () => {
    let current = profile
    if (!current) {
      setMessage('설정에서 프로필을 먼저 저장해 주세요.')
      return
    }
    if (!current.playerCode) {
      current = { ...current, playerCode: generatePlayerCode() }
      await saveProfile(current, profile)
    }
    const file = buildPlayerShareFile(logs, current)
    downloadTextFile(`ftl-summary-${file.playerCode}-${file.generatedWeek}.json`, JSON.stringify(file, null, 2))
    setMessage(`익명 요약(${file.playerCode})을 저장했어요. 이 파일을 코치에게 보내 주세요.`)
  }

  const syncServer = async () => {
    if (!profile?.teamCode) {
      setMessage('설정 → 팀 공유 서버에서 팀 코드를 먼저 입력하세요.')
      return
    }
    try {
      let current = profile
      if (!current.playerCode) {
        current = { ...current, playerCode: generatePlayerCode() }
        await saveProfile(current, profile)
      }
      await uploadPlayerSummary(current, buildPlayerShareFile(logs, current))
      let teamNote = ''
      try {
        await saveTeamSnapshot(await fetchTeam(current))
        teamNote = ' 팀 평균과 팀 계획도 받았어요.'
      } catch (error) {
        teamNote = ` (${error instanceof Error ? error.message : '팀 정보 없음'})`
      }
      setMessage(`서버로 익명 요약을 보냈어요.${teamNote}`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '서버와 주고받지 못했어요.')
    }
  }

  const importTeam = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      await saveTeamSnapshot(parseTeamShareFile(await readFileAsText(file)))
      setMessage('팀 평균과 이번 주 팀 계획을 불러왔어요.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '불러오기에 실패했어요.')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const lastWeek = startOfWeekISO(addDaysISO(todayISO(), -7))
  const lastWeekLoad = mine.weeks.find((week) => week.weekStart === lastWeek)?.load ?? 0

  return (
    <div>
      <PageHeader title="비교 · 경쟁" description="지난 4주 평균을 우리 팀(익명)과 출처 있는 엘리트·프로 기준과 비교해요." />

      {percentile !== null ? (
        <Card className="mb-6 bg-gradient-to-r from-emerald-600 to-sky-600 p-5 text-white">
          <p className="text-sm opacity-90">우리 팀 {team!.data.playerCount}명 중 나의 훈련량 위치</p>
          <p className="mt-1 text-3xl font-bold">{percentile >= 50 ? `상위 ${Math.max(1, 100 - percentile)}%` : `하위 ${Math.max(1, percentile)}%`}</p>
          <p className="mt-1 text-xs opacity-80">다른 선수의 이름이나 코드는 보이지 않아요. 팀 전체 분포 안에서 내 위치만 보여 줘요.</p>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="주간 평균 비교"
            action={
              <Select aria-label="비교 기준" className="mt-0 w-auto text-xs" value={bench.id} onChange={(event) => setBenchId(event.target.value)}>
                {BENCHMARKS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Select>
            }
          />
          <div className="space-y-5 p-4">
            {myLoad === 0 ? (
              <p className="rounded-lg bg-slate-50 p-2 text-xs text-slate-500">‘나’ 값은 지난 4주(끝난 주) 평균이에요. 기록이 한 주 이상 쌓이면 채워져요.</p>
            ) : null}
            <CompareRow label="주간 훈련 시간" mine={myMinutes} team={teamAvg?.weeklyMinutes} bench={bench.weeklyMinutes} unit="분" />
            <CompareRow label="주간 훈련 부하 (시간×RPE)" mine={myLoad} team={teamAvg?.weeklyLoad} bench={bench.weeklyLoad} unit="" />
            <CompareRow label="주간 훈련·경기 횟수" mine={mySessions} team={teamAvg ? Math.round(teamAvg.weeklySessions) : undefined} bench={Math.round(bench.weeklySessions)} unit="회" />
            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <p>
                <b>기준:</b> {bench.label} {bench.estimate ? <Badge color="amber">추정치</Badge> : <Badge color="emerald">논문 수치</Badge>}
              </p>
              <p className="mt-1">{bench.note}</p>
              <p className="mt-1">
                출처:{' '}
                <a href={bench.source.url} target="_blank" rel="noreferrer" className="text-sky-700 underline">
                  {bench.source.title}
                </a>
              </p>
              <p className="mt-1">
                국가대표팀의 주간 훈련 부하는 공개된 자료가 없어 프로 1군 자료로 대신합니다. 기준값보다 많이 하는 것이 목표가 아니라, 내 나이에 맞는 꾸준함이 목표예요.
              </p>
            </div>
            {lastWeekLoad > 0 && myLoad > 0 && lastWeekLoad > myLoad * 1.5 ? (
              <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                지난주 부하가 4주 평균보다 50% 이상 많아요. 갑자기 늘리면 다치기 쉬우니 회복도 계획해 주세요.
              </p>
            ) : null}
          </div>
        </Card>

        <Card>
          <CardHeader title="🤝 팀 공유 (익명)" />
          <div className="space-y-4 p-4 text-sm text-slate-700">
            {profile?.teamCode ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <p className="font-semibold text-slate-900">🌐 팀 서버 ({profile.teamCode})</p>
                <p className="mt-1 text-xs text-slate-600">내 익명 요약을 보내고, 팀 평균·팀 계획을 한 번에 받아요.</p>
                <Button className="mt-2" onClick={() => void syncServer()}>
                  서버와 주고받기
                </Button>
              </div>
            ) : (
              <p className="rounded-lg bg-slate-50 p-2 text-xs text-slate-500">설정에서 팀 코드를 넣으면 파일 대신 서버로 바로 주고받을 수 있어요.</p>
            )}
            <div>
              <p className="font-semibold text-slate-900">1. 코치에게 내 주간 요약 보내기 (파일)</p>
              <p className="mt-1 text-xs text-slate-500">
                최근 {SHARE_WEEKS}주의 숫자 요약만 담겨요: 익명 코드, 연령대, 포지션 그룹, 주간 횟수·시간·부하·목표 달성도·회고율, 연습 주제 횟수.
                이름·팀명·회고 글·상대팀·날짜별 기록·건강 정보는 들어가지 않아요.
                {profile?.shareWellness ? ' (설정에 따라 컨디션·멘탈 주간 평균 포함)' : ''}
              </p>
              <Button className="mt-2" onClick={() => void exportSummary()}>
                익명 요약 파일 만들기
              </Button>
            </div>
            <div>
              <p className="font-semibold text-slate-900">2. 코치가 준 팀 파일 불러오기 (파일)</p>
              <p className="mt-1 text-xs text-slate-500">팀 평균(3명 이상일 때만)과 이번 주 팀 훈련 포커스가 들어 있어요.</p>
              <Button className="mt-2" variant="secondary" onClick={() => fileRef.current?.click()}>
                팀 파일 불러오기
              </Button>
              <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(event) => void importTeam(event)} />
            </div>
            {team?.data.plan ? (
              <div className="rounded-lg bg-sky-50 p-3">
                <p className="text-xs font-semibold text-sky-700">이번 주 팀 포커스</p>
                <p className="mt-1 font-medium text-slate-900">{team.data.plan.focus.join(' · ') || '-'}</p>
                {team.data.plan.mentalTheme ? <p className="mt-1 text-xs text-slate-600">멘탈 테마: {team.data.plan.mentalTheme}</p> : null}
              </div>
            ) : null}
            {message ? <p className="rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">{message}</p> : null}
          </div>
        </Card>
      </div>
    </div>
  )
}
