import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { Button, Card, CardHeader, PageHeader, StatTile } from '../components/ui'
import { ScheduleCalendarCard } from '../components/ScheduleCalendarCard'
import { StatCharts } from '../components/StatCharts'
import { WeeklyReviewForm } from '../components/WeeklyReviewForm'
import { currentStreakDays, goalProgress, summarizeWeek, weekLogs } from '../lib/stats'
import { activeExperiment, findPendingAction, levelFor, totalXp } from '../lib/pdca'
import { ProgressBar } from '../components/ui'
import { defaultBenchmarkFor } from '../lib/benchmarks'
import { HABIT_LABELS, mentalCount } from '../lib/mental'
import { toggleMindHabit } from '../lib/repo'
import { cx } from '../lib/utils'
import { formatDuration, formatKoreanDate, formatWeekRange, startOfWeekISO, todayISO } from '../lib/date'

export function DashboardPage() {
  const logs = useLiveQuery(() => db.logs.toArray(), [])
  const profile = useLiveQuery(() => db.profile.get('me'), [])
  const weekStart = startOfWeekISO()
  const weekReview = useLiveQuery(async () => {
    return db.weeklyReviews.where('weekStart').equals(weekStart).first()
  }, [weekStart])

  const allLogs = logs ?? []
  const summary = summarizeWeek(allLogs, weekStart)
  const streak = currentStreakDays(allLogs)
  const targetMinutes = profile?.weeklyTargetMinutes ?? 0
  const targetCount = profile?.weeklyTargetCount ?? 0
  const minutesProgress = goalProgress(summary.minutes, targetMinutes)
  const countProgress = goalProgress(summary.count, targetCount)
  const thisWeekLogs = useMemo(() => weekLogs(allLogs, weekStart), [allLogs, weekStart])
  const hasTodayLog = allLogs.some((log) => log.date === todayISO())
  const experiments = useLiveQuery(() => db.experiments.toArray(), []) ?? []
  const team = useLiveQuery(() => db.teamSnapshot.get('team'), [])
  const allHabits = useLiveQuery(() => db.mindHabits.toArray(), []) ?? []
  const allRoutines = useLiveQuery(() => db.mindsetRoutines.toArray(), []) ?? []
  const level = levelFor(totalXp(allLogs, experiments, mentalCount(allHabits, allRoutines)))
  const pending = findPendingAction(allLogs)
  const experiment = activeExperiment(experiments)
  const todayHabits = useLiveQuery(() => db.mindHabits.where('date').equals(todayISO()).toArray(), []) ?? []
  const routine = useLiveQuery(() => db.mindsetRoutines.filter((item) => item.kind === 'routine' && item.active !== false).first(), [])
  const elite = defaultBenchmarkFor(profile?.ageGroup === 'adult' ? 'U18' : profile?.ageGroup)
  const elitePct = Math.round((summary.load / elite.weeklyLoad) * 100)

  return (
    <div>
      <PageHeader
        title={profile?.name ? `${profile.name}, 오늘도 90분+` : '오늘도 90분+'}
        description={`${formatKoreanDate(todayISO())} · ${formatWeekRange(weekStart)}`}
        action={
          <Link to={hasTodayLog ? '/logs' : '/quick'}>
            <Button>{hasTodayLog ? '기록 목록 보기' : '⚡ 오늘 30초 기록'}</Button>
          </Link>
        }
      />

      <Link to="/compare" className="mb-4 block rounded-2xl bg-[#121214] p-4 text-white shadow-sm">
        <div className="flex items-center justify-between text-xs text-white/60">
          <span>이번 주 vs 유럽 엘리트 {elite.ageGroup ?? 'U15'} 주간 부하</span>
          <span>비교 보기 →</span>
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-3xl font-bold text-[#ff8a1c]">{elitePct}%</span>
          <span className="text-sm text-white/70">
            {summary.load.toLocaleString()} / {elite.weeklyLoad.toLocaleString()}
          </span>
        </div>
        <div className="mt-2">
          <ProgressBar value={elitePct} color="bg-[#ff8a1c]" />
        </div>
        <p className="mt-2 text-xs text-[#ffb975]">
          {elitePct >= 100 ? '🎉 이번 주 엘리트 수준 달성! 회복도 챙겨요.' : `보통 강도로 약 ${Math.ceil((elite.weeklyLoad - summary.load) / 5)}분 더 하면 엘리트 수준 🔥`}
        </p>
      </Link>

      <div className="mb-6 grid gap-3 lg:grid-cols-3">
        <Link to="/growth" className="block">
          <Card className="h-full p-4 transition-shadow hover:shadow-md">
            <p className="text-xs text-slate-500">내 레벨</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {level.emoji} {level.title}
            </p>
            <div className="mt-2">
              <ProgressBar value={level.progress} />
            </div>
            <p className="mt-1 text-xs text-slate-500">연속 기록 {streak}일 🔥</p>
          </Card>
        </Link>
        <Card className="p-4">
          <p className="text-xs font-semibold text-sky-700">✔️ 다음 기록에서 검증할 행동</p>
          <p className="mt-1 text-sm font-medium text-slate-900">{pending ? `“${pending.action}”` : '회고에서 다음 행동을 하나 정해 보세요.'}</p>
          {experiment ? <p className="mt-2 text-xs text-violet-700">🧪 실험 중: {experiment.title}</p> : null}
        </Card>
        <Card className="p-4 lg:col-span-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-violet-700">🧠 오늘의 멘탈 훈련</p>
            <Link to="/mindset" className="text-xs text-slate-500 underline">
              멘탈 코칭 →
            </Link>
          </div>
          <Link to="/prep" className="mt-2 flex items-center justify-between rounded-xl bg-violet-600 px-4 py-3 text-white">
            <span className="text-sm font-bold">⏱️ 훈련 전 3분 멘탈 준비</span>
            <span className="text-xs opacity-80">호흡 → 시각화 → 큐워드</span>
          </Link>
          <div className="mt-2 flex flex-wrap gap-2">
            {HABIT_LABELS.map((label) => {
              const done = todayHabits.some((item) => item.label === label)
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={done}
                  onClick={() => void toggleMindHabit(todayISO(), label)}
                  className={cx('rounded-full border px-4 py-2 text-sm font-medium', done ? 'border-violet-600 bg-violet-600 text-white' : 'border-slate-300 bg-white text-slate-700')}
                >
                  {done ? '✓ ' : ''}
                  {label}
                </button>
              )
            })}
          </div>
          {routine?.cue ? <p className="mt-2 text-sm text-slate-700">오늘의 큐워드: <b>“{routine.cue}”</b></p> : null}
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-emerald-700">🎯 이번 주 팀 포커스</p>
          <p className="mt-1 text-sm font-medium text-slate-900">
            {team?.data.plan?.focus.length ? team.data.plan.focus.join(' · ') : '코치에게 받은 팀 파일을 성장 → 비교에서 불러오면 보여요.'}
          </p>
          {team?.data.plan?.mentalTheme ? <p className="mt-2 text-xs text-slate-600">멘탈 테마: {team.data.plan.mentalTheme}</p> : null}
        </Card>
      </div>

      <StatCharts logs={allLogs} />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile label="이번 주 기록" value={`${summary.count}회`} />
        <StatTile label="이번 주 시간" value={formatDuration(summary.minutes)} />
        <StatTile label="훈련 부하" value={String(summary.load)} hint="시간 × RPE" />
        <StatTile label="연속 기록" value={`${streak}일`} />
      </div>

      {targetMinutes > 0 || targetCount > 0 ? (
        <Card className="mt-6">
          <CardHeader title="주간 목표" />
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            {targetCount > 0 ? (
              <div>
                <div className="mb-1 flex justify-between text-sm text-slate-600">
                  <span>훈련 횟수</span>
                  <span>
                    {summary.count}/{targetCount}회
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200">
                  <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${countProgress}%` }} />
                </div>
              </div>
            ) : null}
            {targetMinutes > 0 ? (
              <div>
                <div className="mb-1 flex justify-between text-sm text-slate-600">
                  <span>훈련 시간</span>
                  <span>
                    {formatDuration(summary.minutes)}/{formatDuration(targetMinutes)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200">
                  <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${minutesProgress}%` }} />
                </div>
              </div>
            ) : null}
          </div>
        </Card>
      ) : null}

      <div className="mt-6">
        <ScheduleCalendarCard weekStart={weekStart} />
      </div>

      <div className="mt-6">
        <WeeklyReviewForm weekStart={weekStart} existing={weekReview} logs={thisWeekLogs} />
      </div>
    </div>
  )
}
