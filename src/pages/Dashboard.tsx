import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { Button, Card, CardHeader, PageHeader, StatTile } from '../components/ui'
import { ScheduleCalendarCard } from '../components/ScheduleCalendarCard'
import { StatCharts } from '../components/StatCharts'
import { WeeklyReviewForm } from '../components/WeeklyReviewForm'
import { currentStreakDays, goalProgress, summarizeWeek, weekLogs } from '../lib/stats'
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

  return (
    <div>
      <PageHeader
        title={profile?.name ? `${profile.name}의 대시보드` : '대시보드'}
        description={`${formatKoreanDate(todayISO())} · ${formatWeekRange(weekStart)}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Link to={hasTodayLog ? '/training' : '/training/new'}>
              <Button>{hasTodayLog ? '훈련 기록' : '훈련 기록 작성'}</Button>
            </Link>
            <Link to="/matches/new">
              <Button variant="secondary">경기 기록 작성</Button>
            </Link>
          </div>
        }
      />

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
