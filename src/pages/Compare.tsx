import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { CompareBoard } from '../components/CompareBoard'
import { saveProfile, saveTeamSnapshot } from '../lib/repo'
import { buildPlayerShareFile, generatePlayerCode, parseTeamShareFile, SHARE_WEEKS } from '../lib/share'
import { downloadTextFile, readFileAsText } from '../lib/utils'
import { fetchTeam, uploadPlayerSummary } from '../lib/sync'
import { Button, Card, CardHeader, PageHeader } from '../components/ui'

export function ComparePage() {
  const logs = useLiveQuery(() => db.logs.toArray(), []) ?? []
  const profile = useLiveQuery(() => db.profile.get('me'), [])
  const team = useLiveQuery(() => db.teamSnapshot.get('team'), [])
  const [message, setMessage] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)

  // 비교는 '지난 4주(완료된 주)' 평균으로 한다.
  const mine = buildPlayerShareFile(logs, { playerCode: profile?.playerCode ?? 'P-XXXX' })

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

  return (
    <div>
      <PageHeader title="비교 · 경쟁" description="내 기록을 엘리트 아카데미·프로 1군·우리 팀(익명) 기준선에 항상 나란히 비교해요." />

      <CompareBoard weeks={mine.weeks} ageGroup={profile?.ageGroup} team={team?.data} />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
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
