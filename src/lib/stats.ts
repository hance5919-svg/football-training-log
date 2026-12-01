import type { LogEntry, TrainingSegment } from '../db/types'
import { addDaysISO, startOfWeekISO, todayISO } from './date'

export interface WeekSummary {
  weekStart: string
  count: number
  minutes: number
  load: number
  rpeAvg: number | null
  confidenceAvg: number | null
  focusAvg: number | null
  stressAvg: number | null
}

export function calcLoad(log: Pick<LogEntry, 'minutes' | 'rpe'>): number {
  return Math.round(log.minutes * log.rpe)
}

export function sumSegmentMinutes(segments: TrainingSegment[]): number {
  return segments.reduce((sum, segment) => sum + (segment.minutes ?? 0), 0)
}

export function summarizeWeek(
  logs: LogEntry[],
  weekStart: string,
): WeekSummary {
  const weekLogs = logs.filter((log) => startOfWeekISO(log.date) === weekStart)
  const scores = weekLogs
    .map((log) => log.mind)
    .filter(Boolean)
  const average = (values: Array<number | undefined>): number | null => {
    const nums = values.filter(
      (value): value is number => typeof value === 'number' && !Number.isNaN(value),
    )
    if (nums.length === 0) return null
    return Math.round((nums.reduce((sum, n) => sum + n, 0) / nums.length) * 10) / 10
  }
  const totalMinutes = weekLogs.reduce((sum, log) => sum + log.minutes, 0)
  return {
    weekStart,
    count: weekLogs.length,
    minutes: totalMinutes,
    load: weekLogs.reduce((sum, log) => sum + calcLoad(log), 0),
    rpeAvg: average(weekLogs.map((log) => log.rpe)),
    confidenceAvg: average(scores.map((mind) => mind.confidence)),
    focusAvg: average(scores.map((mind) => mind.focus)),
    stressAvg: average(scores.map((mind) => mind.stress)),
  }
}

export function weeklySeries(logs: LogEntry[], weeks: number, offsetWeeks = 0): WeekSummary[] {
  const currentWeek = startOfWeekISO(addDaysISO(todayISO(), -7 * offsetWeeks))
  const result: WeekSummary[] = []
  for (let index = weeks - 1; index >= 0; index -= 1) {
    result.push(summarizeWeek(logs, addDaysISO(currentWeek, -7 * index)))
  }
  return result
}

export function currentStreakDays(logs: LogEntry[]): number {
  const dates = [...new Set(logs.map((log) => log.date))].sort((a, b) => (a < b ? 1 : -1))
  if (dates.length === 0) return 0
  const today = todayISO()
  let cursor = dates[0] === today ? today : addDaysISO(today, -1)
  let streak = 0
  for (const date of dates) {
    if (date === cursor) {
      streak += 1
      cursor = addDaysISO(cursor, -1)
    } else {
      break
    }
  }
  return streak
}

export function typeDistribution(logs: LogEntry[]): Array<{ name: string; value: number }> {
  const counts = new Map<string, number>()
  for (const log of logs) {
    counts.set(log.type, (counts.get(log.type) ?? 0) + 1)
  }
  const labels: Record<string, string> = {
    team: '팀 훈련',
    individual: '개인 훈련',
    gym: '웨이트',
    recovery: '회복',
  }
  return [...counts.entries()].map(([key, value]) => ({
    name: labels[key] ?? key,
    value,
  }))
}

export function mindTrend(logs: LogEntry[]): Array<{
  date: string
  confidence: number | null
  focus: number | null
  stress: number | null
}> {
  return [...logs]
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .filter((log) => log.mind)
    .slice(-30)
    .map((log) => ({
      date: log.date,
      confidence: log.mind.confidence ?? null,
      focus: log.mind.focus ?? null,
      stress: log.mind.stress ?? null,
    }))
}

export function goalProgress(value: number, target: number): number {
  if (target <= 0) return 0
  return Math.min(100, Math.round((value / target) * 100))
}

export function weekLogs(logs: LogEntry[], weekStart: string): LogEntry[] {
  return logs.filter((log) => startOfWeekISO(log.date) === weekStart)
}

export function recentLogs(logs: LogEntry[], count = 5): LogEntry[] {
  return [...logs]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, count)
}
