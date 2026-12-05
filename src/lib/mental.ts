import type { LogEntry, MindHabit, MindsetRoutine } from '../db/types'
import { addDaysISO, startOfWeekISO } from './date'
import { calcLoad } from './stats'

/** 매일 체크하는 멘탈 훈련 습관 */
export const HABIT_LABELS = ['호흡 훈련', '시각화 훈련']

export function mentalCount(habits: MindHabit[] = [], routines: MindsetRoutine[] = []): number {
  return habits.length + routines.reduce((sum, routine) => sum + (routine.practiceLog?.length ?? 0), 0)
}

export interface WeekRecap {
  sessions: number
  load: number
  prevLoad: number
  goalAvg: number | null
  prevGoalAvg: number | null
  checks: number
  mentalDays: number
  bestWeek: boolean
}

function avg(values: Array<number | undefined>): number | null {
  const nums = values.filter((value): value is number => typeof value === 'number')
  return nums.length ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : null
}

/** 주간 리캡: 이번 주와 지난주를 비교하고 개인 최고 주인지 알려 준다 */
export function weekRecap(logs: LogEntry[], habits: MindHabit[], weekStart: string): WeekRecap {
  const prevStart = addDaysISO(weekStart, -7)
  const inWeek = (start: string) => logs.filter((log) => startOfWeekISO(log.date) === start)
  const now = inWeek(weekStart)
  const prev = inWeek(prevStart)
  const load = now.reduce((sum, log) => sum + calcLoad(log), 0)
  const loads = new Map<string, number>()
  for (const log of logs) {
    const key = startOfWeekISO(log.date)
    loads.set(key, (loads.get(key) ?? 0) + calcLoad(log))
  }
  const bestOther = Math.max(0, ...[...loads.entries()].filter(([key]) => key !== weekStart).map(([, value]) => value))
  return {
    sessions: now.length,
    load,
    prevLoad: prev.reduce((sum, log) => sum + calcLoad(log), 0),
    goalAvg: avg(now.map((log) => log.goalScore)),
    prevGoalAvg: avg(prev.map((log) => log.goalScore)),
    checks: now.filter((log) => log.prevCheck?.result === 'done').length,
    mentalDays: new Set(habits.filter((habit) => startOfWeekISO(habit.date) === weekStart).map((habit) => habit.date)).size,
    bestWeek: load > 0 && load > bestOther && loads.size > 1,
  }
}
