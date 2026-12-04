import { useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { TeamMemberSummary, TeamPlan, TeamPlanBlock } from '../db/types'
import { addDaysISO, formatWeekRange, startOfWeekISO, todayISO } from '../lib/date'
import { FOCUS_AREAS } from '../lib/pdca'
import { importTeamMember, saveTeamPlan } from '../lib/repo'
import { buildTeamShareFile, loadSpike, MIN_TEAM_SIZE, parsePlayerShareFile, recentAverage } from '../lib/share'
import { downloadTextFile, readFileAsText, uid } from '../lib/utils'
import { fetchMembers, uploadTeam } from '../lib/sync'
import { Badge, Button, Card, CardHeader, ChipPicker, Input, PageHeader, Select, StatTile } from '../components/ui'

const DAYS = ['월', '화', '수', '목', '금', '토', '일']

interface MemberView {
  member: TeamMemberSummary
  minutes: number
  load: number
  sessions: number
  spike: number | null
  goal: number | null
  reflection: number | null
  actionDone: number | null
  fatigue: number | null
  stress: number | null
  confidence: number | null
  flags: string[]
}

function lastDone<T>(member: TeamMemberSummary, pick: (week: TeamMemberSummary['weeks'][number]) => T | null | undefined): T | null {
  const current = startOfWeekISO(todayISO())
  const weeks = member.weeks.filter((week) => week.weekStart < current && week.sessions > 0)
  for (let i = weeks.length - 1; i >= 0; i -= 1) {
    const value = pick(weeks[i])
    if (value !== null && value !== undefined) return value
  }
  return null
}

function viewOf(member: TeamMemberSummary): MemberView {
  const spike = loadSpike(member.weeks)
  const fatigue = lastDone(member, (week) => week.wellness?.fatigueAvg)
  const stress = lastDone(member, (week) => week.wellness?.stressAvg)
  const confidence = lastDone(member, (week) => week.wellness?.confidenceAvg)
  const reflection = lastDone(member, (week) => week.reflectionRate)
  const flags: string[] = []
  if (spike !== null && spike >= 1.5) flags.push('부하 급증')
  if (spike !== null && spike <= 0.5) flags.push('부하 급감')
  if (fatigue !== null && fatigue >= 4) flags.push('피로 높음')
  if (stress !== null && stress >= 4) flags.push('스트레스 높음')
  if (reflection !== null && reflection < 40) flags.push('회고 부족')
  return {
    member,
    minutes: recentAverage(member.weeks, 'minutes'),
    load: recentAverage(member.weeks, 'load'),
    sessions: recentAverage(member.weeks, 'sessions'),
    spike,
    goal: lastDone(member, (week) => week.goalScoreAvg),
    reflection,
    actionDone: lastDone(member, (week) => week.actionDoneRate),
    fatigue,
    stress,
    confidence,
    flags,
  }
}

function PlanDesigner({ views, existing }: { views: MemberView[]; existing?: TeamPlan }) {
  const nextWeek = startOfWeekISO(addDaysISO(todayISO(), 7))
  const [weekStart, setWeekStart] = useState(existing?.weekStart ?? nextWeek)
  const [focus, setFocus] = useState<string[]>(existing?.focus ?? [])
  const [mentalTheme, setMentalTheme] = useState(existing?.mentalTheme ?? '')
  const [blocks, setBlocks] = useState<TeamPlanBlock[]>(existing?.blocks ?? [])
  const [saved, setSaved] = useState(false)
  const teamLoad = views.length ? Math.round(views.reduce((sum, view) => sum + view.load, 0) / views.length) : 0
  const [targetMin, setTargetMin] = useState(existing?.targetLoadMin ?? Math.round(teamLoad * 0.9))
  const [targetMax, setTargetMax] = useState(existing?.targetLoadMax ?? Math.round(teamLoad * 1.1))
  const plannedLoad = blocks.reduce((sum, block) => sum + block.minutes * block.intensity, 0)

  const addBlock = () => setBlocks((current) => [...current, { id: uid('blk'), day: DAYS[current.length % 7], theme: focus[0] ?? '패스', minutes: 90, intensity: 5 }])
  const update = (id: string, patch: Partial<TeamPlanBlock>) => setBlocks((current) => current.map((block) => (block.id === id ? { ...block, ...patch } : block)))

  const save = async () => {
    await saveTeamPlan({ weekStart, focus, mentalTheme: mentalTheme.trim() || undefined, blocks, targetLoadMin: targetMin, targetLoadMax: targetMax }, existing)
    setSaved(true)
  }

  return (
    <div className="space-y-4 p-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm">
          <span className="font-medium text-slate-700">대상 주</span>
          <Select value={weekStart} onChange={(event) => setWeekStart(event.target.value)}>
            <option value={startOfWeekISO()}>이번 주 ({formatWeekRange(startOfWeekISO())})</option>
            <option value={nextWeek}>다음 주 ({formatWeekRange(nextWeek)})</option>
          </Select>
        </label>
        <label className="text-sm">
          <span className="font-medium text-slate-700">목표 부하 최소</span>
          <Input type="number" value={targetMin} onChange={(event) => setTargetMin(Number(event.target.value))} />
        </label>
        <label className="text-sm">
          <span className="font-medium text-slate-700">목표 부하 최대</span>
          <Input type="number" value={targetMax} onChange={(event) => setTargetMax(Number(event.target.value))} />
        </label>
      </div>
      <div>
        <p className="text-sm font-medium text-slate-700">이번 주 팀 포커스 (선수 기록 화면의 목표 추천에 표시)</p>
        <ChipPicker options={FOCUS_AREAS} selected={focus} multi onPick={(tag) => setFocus((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]))} />
      </div>
      <label className="block text-sm">
        <span className="font-medium text-slate-700">멘탈 테마 (멘탈코치)</span>
        <Input placeholder="예) 실수 후 3초 리셋" value={mentalTheme} onChange={(event) => setMentalTheme(event.target.value)} />
      </label>
      <div>
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-700">훈련 블록</p>
          <Button size="sm" variant="secondary" onClick={addBlock}>
            블록 추가
          </Button>
        </div>
        <div className="mt-2 space-y-2">
          {blocks.map((block) => (
            <div key={block.id} className="grid grid-cols-[4rem_1fr_5rem_5rem_2rem] items-center gap-2">
              <Select aria-label="요일" className="mt-0" value={block.day} onChange={(event) => update(block.id, { day: event.target.value })}>
                {DAYS.map((day) => (
                  <option key={day}>{day}</option>
                ))}
              </Select>
              <Input aria-label="주제" className="mt-0" value={block.theme} onChange={(event) => update(block.id, { theme: event.target.value })} />
              <Input aria-label="시간(분)" className="mt-0" type="number" value={block.minutes} onChange={(event) => update(block.id, { minutes: Number(event.target.value) })} />
              <Input aria-label="강도 RPE" className="mt-0" type="number" min={1} max={10} value={block.intensity} onChange={(event) => update(block.id, { intensity: Number(event.target.value) })} />
              <button type="button" aria-label="블록 삭제" className="text-slate-400 hover:text-red-600" onClick={() => setBlocks((current) => current.filter((item) => item.id !== block.id))}>
                ✕
              </button>
            </div>
          ))}
        </div>
        <p className={`mt-2 text-xs ${plannedLoad > targetMax ? 'text-red-600' : plannedLoad < targetMin ? 'text-amber-700' : 'text-emerald-700'}`}>
          계획 부하 {plannedLoad} / 목표 {targetMin}~{targetMax} {plannedLoad > targetMax ? '· 너무 많아요' : plannedLoad < targetMin ? '· 조금 적어요' : '· 적정'}
        </p>
      </div>
      <div className="flex items-center justify-end gap-2">
        {saved ? <span className="text-xs text-emerald-700">저장했어요</span> : null}
        <Button onClick={() => void save()}>팀 계획 저장</Button>
      </div>
    </div>
  )
}

export function CoachPage() {
  const loaded = useLiveQuery(() => db.teamMembers.toArray(), [])
  const members = useMemo(() => loaded ?? [], [loaded])
  const plans = useLiveQuery(() => db.teamPlans.orderBy('weekStart').reverse().toArray(), []) ?? []
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const views = useMemo(() => members.map(viewOf).sort((a, b) => b.load - a.load), [members])
  const latestPlan = plans[0]
  const profile = useLiveQuery(() => db.profile.get('me'), [])
  const connected = Boolean(profile?.teamCode && profile.coachKey)

  const pullFromServer = async () => {
    try {
      const files = await fetchMembers(profile!)
      for (const file of files) await importTeamMember(file)
      setMessage(`서버에서 선수 ${files.length}명의 요약을 불러왔어요.`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '불러오지 못했어요.')
    }
  }

  const pushToServer = async () => {
    try {
      await uploadTeam(profile!, buildTeamShareFile(members, latestPlan))
      setMessage('팀 평균과 팀 계획을 서버에 올렸어요. 선수들이 ‘서버와 주고받기’를 누르면 받아요.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '올리지 못했어요.')
    }
  }

  const importFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])]
    let ok = 0
    const errors: string[] = []
    for (const file of files) {
      try {
        await importTeamMember(parsePlayerShareFile(await readFileAsText(file)))
        ok += 1
      } catch (error) {
        errors.push(`${file.name}: ${error instanceof Error ? error.message : '실패'}`)
      }
    }
    setMessage(`${ok}개 불러옴${errors.length ? ` · 실패: ${errors.join(', ')}` : ''}`)
    if (fileRef.current) fileRef.current.value = ''
  }

  const exportTeam = () => {
    try {
      const file = buildTeamShareFile(members, latestPlan)
      downloadTextFile(`ftl-team-${file.generatedWeek}.json`, JSON.stringify(file, null, 2))
      setMessage('팀 파일을 만들었어요. 선수들에게 보내 주세요 (선수별 값·코드는 들어 있지 않아요).')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '만들기에 실패했어요.')
    }
  }

  const focusTotals = useMemo(() => {
    const totals: Record<string, number> = {}
    for (const member of members) {
      for (const week of member.weeks.slice(-4)) {
        for (const [area, count] of Object.entries(week.focusAreas)) totals[area] = (totals[area] ?? 0) + count
      }
    }
    return FOCUS_AREAS.map((area) => ({ area, count: totals[area] ?? 0 })).sort((a, b) => a.count - b.count)
  }, [members])

  const flagged = views.filter((view) => view.flags.length > 0)
  const avgReflection = views.length ? Math.round(views.reduce((sum, view) => sum + (view.reflection ?? 0), 0) / views.length) : 0
  const suggestions: string[] = []
  if (flagged.some((view) => view.flags.includes('부하 급증') || view.flags.includes('피로 높음'))) suggestions.push('부하 급증·피로 높은 선수가 있어요. 다음 주 초반 강도를 낮추거나 개별 회복 블록을 넣어 보세요.')
  if (avgReflection < 50 && views.length) suggestions.push(`팀 회고 작성률이 ${avgReflection}%예요. 훈련 끝 5분 ‘한 줄 회고’ 시간을 넣어 보세요.`)
  if (focusTotals.length && members.length) suggestions.push(`최근 4주 팀이 가장 덜 연습한 주제: ${focusTotals.slice(0, 3).map((item) => item.area).join(', ')}`)
  if (views.some((view) => (view.actionDone ?? 100) < 40)) suggestions.push('다음 행동 실천율이 낮은 선수가 있어요. 실천 가능한 작은 행동으로 쪼개도록 1:1 피드백을 권해요.')

  return (
    <div>
      <PageHeader title="코치 모드" description="감독·코치·멘탈코치용. 선수들이 보낸 익명 요약으로 팀 훈련을 설계해요. 모든 데이터는 이 기기에만 저장돼요." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="불러온 선수" value={`${members.length}명`} hint={members.length < MIN_TEAM_SIZE ? `${MIN_TEAM_SIZE}명부터 팀 평균 공유 가능` : undefined} />
        <StatTile label="팀 4주 평균 부하" value={views.length ? String(Math.round(views.reduce((s, v) => s + v.load, 0) / views.length)) : '-'} />
        <StatTile label="팀 회고 작성률" value={views.length ? `${avgReflection}%` : '-'} />
        <StatTile label="확인 필요" value={`${flagged.length}명`} />
      </div>

      <Card className="mt-6">
        <CardHeader
          title="선수별 현황"
          action={
            <div className="flex flex-wrap justify-end gap-2">
              {connected ? (
                <>
                  <Button size="sm" onClick={() => void pullFromServer()}>
                    🌐 서버에서 불러오기
                  </Button>
                  <Button size="sm" onClick={() => void pushToServer()} disabled={members.length < MIN_TEAM_SIZE}>
                    🌐 팀 정보 올리기
                  </Button>
                </>
              ) : null}
              <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                파일 불러오기
              </Button>
              <Button size="sm" variant="secondary" onClick={exportTeam} disabled={members.length < MIN_TEAM_SIZE}>
                팀 파일 만들기
              </Button>
            </div>
          }
        />
        <input ref={fileRef} type="file" multiple accept="application/json" className="hidden" onChange={(event) => void importFiles(event)} />
        {message ? <p className="mx-4 mt-3 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">{message}</p> : null}
        <div className="overflow-x-auto p-4">
          {views.length === 0 ? (
            <p className="text-sm text-slate-500">
              {connected
                ? '‘서버에서 불러오기’를 누르면 팀 코드로 요약을 보낸 선수들이 보여요.'
                : '설정에서 ‘새 팀 만들기’로 팀 서버를 쓰거나, 선수들이 보낸 요약 파일을 불러오세요(여러 개 선택 가능).'}
            </p>
          ) : (
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="text-slate-500">
                <tr>
                  <th className="py-2">선수 코드 / 코치 메모</th>
                  <th>포지션</th>
                  <th>주 횟수</th>
                  <th>주 시간</th>
                  <th>주 부하</th>
                  <th>지난주/평균</th>
                  <th>목표 달성</th>
                  <th>회고율</th>
                  <th>실천율</th>
                  <th>멘탈·컨디션</th>
                  <th>확인</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {views.map((view) => (
                  <tr key={view.member.playerCode}>
                    <td className="py-2">
                      <span className="font-mono font-semibold">{view.member.playerCode}</span>
                      <input
                        aria-label={`${view.member.playerCode} 코치 메모`}
                        placeholder="메모(이 기기에만)"
                        defaultValue={view.member.coachAlias ?? ''}
                        onBlur={(event) => void db.teamMembers.update(view.member.playerCode, { coachAlias: event.target.value.trim() || undefined })}
                        className="ml-2 w-24 rounded border border-slate-200 px-1 py-0.5"
                      />
                    </td>
                    <td>{view.member.positionGroup ?? '-'}</td>
                    <td>{view.sessions}</td>
                    <td>{view.minutes}</td>
                    <td>{view.load}</td>
                    <td>{view.spike ?? '-'}</td>
                    <td>{view.goal ?? '-'}</td>
                    <td>{view.reflection ?? '-'}%</td>
                    <td>{view.actionDone ?? '-'}{view.actionDone !== null ? '%' : ''}</td>
                    <td>
                      {view.fatigue === null && view.stress === null ? (
                        <span className="text-slate-400">비공개</span>
                      ) : (
                        `피로 ${view.fatigue ?? '-'} · 스트레스 ${view.stress ?? '-'} · 자신감 ${view.confidence ?? '-'}`
                      )}
                    </td>
                    <td className="space-x-1">
                      {view.flags.map((flag) => (
                        <Badge key={flag} color={flag.includes('회고') ? 'amber' : 'red'}>
                          {flag}
                        </Badge>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {suggestions.length > 0 ? (
        <Card className="mt-6 p-4">
          <p className="text-sm font-semibold text-slate-900">💡 데이터로 본 팀 훈련 설계 힌트</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {suggestions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="mt-6">
        <CardHeader title="📅 팀 주간 훈련 설계" />
        <PlanDesigner key={`${latestPlan?.id ?? 'new'}-${views.length}`} views={views} existing={latestPlan} />
      </Card>
    </div>
  )
}
