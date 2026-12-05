import { describe, expect, it } from 'vitest'
import type { LogEntry } from '../db/types'
import { addDaysISO, startOfWeekISO, todayISO } from './date'
import { mentalCount, weekRecap } from './mental'
import { totalXp } from './pdca'

const log = (date: string, minutes: number, goalScore?: number): LogEntry => ({ kind: 'training', date, type: 'team', minutes, rpe: 5, tags: [], condition: {}, mind: { emotions: [] }, goalScore, createdAt: 0, updatedAt: 0 })

describe('mental & recap', () => {
  it('counts mental practice into xp', () => {
    const count = mentalCount([{ date: todayISO(), label: '호흡 훈련', createdAt: 0 }], [{ kind: 'routine', title: 'r', steps: [], checklist: [], practiceLog: [1, 2], createdAt: 0, updatedAt: 0 }])
    expect(count).toBe(3)
    expect(totalXp([], [], count)).toBe(9)
  })

  it('compares this week with last week and flags a personal best', () => {
    const week = startOfWeekISO()
    const logs = [log(addDaysISO(week, -7), 60, 2), log(week, 90, 4)]
    const recap = weekRecap(logs, [{ date: week, label: '호흡 훈련', createdAt: 0 }], week)
    expect(recap.load).toBe(450)
    expect(recap.prevLoad).toBe(300)
    expect(recap.goalAvg).toBe(4)
    expect(recap.mentalDays).toBe(1)
    expect(recap.bestWeek).toBe(true)
  })
})
