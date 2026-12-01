import { describe, expect, it } from 'vitest'
import type { LogEntry } from '../db/types'
import { calcLoad, currentStreakDays, sumSegmentMinutes, summarizeWeek, weeklySeries } from './stats'
import { addDaysISO, startOfWeekISO, todayISO } from './date'

function createLog(overrides: Partial<LogEntry>): LogEntry {
  return {
    kind: 'training',
    date: todayISO(),
    type: 'team',
    minutes: 60,
    rpe: 5,
    tags: [],
    condition: {},
    mind: { emotions: [] },
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  }
}

describe('stats helpers', () => {
  it('calculates training load', () => {
    expect(calcLoad({ minutes: 90, rpe: 7 })).toBe(630)
  })

  it('summarizes a single week', () => {
    const weekStart = startOfWeekISO()
    const logs = [
      createLog({ minutes: 60, rpe: 5, mind: { confidence: 4, focus: 4, stress: 2, emotions: [] } }),
      createLog({ date: addDaysISO(weekStart, 1), minutes: 30, rpe: 4, mind: { confidence: 2, focus: 3, stress: 4, emotions: [] } }),
      createLog({ date: addDaysISO(weekStart, -7), minutes: 100, rpe: 8 }),
    ]
    const summary = summarizeWeek(logs, weekStart)
    expect(summary.count).toBe(2)
    expect(summary.minutes).toBe(90)
    expect(summary.load).toBe(420)
    expect(summary.confidenceAvg).toBe(3)
    expect(summary.stressAvg).toBe(3)
  })

  it('builds a weekly series for the requested range', () => {
    const logs = [createLog({})]
    const series = weeklySeries(logs, 4)
    expect(series).toHaveLength(4)
    expect(series.at(-1)?.count).toBe(1)
  })

  it('sums segment minutes, ignoring missing values', () => {
    expect(
      sumSegmentMinutes([
        { id: 'a', phase: 'warmup', minutes: 15 },
        { id: 'b', phase: 'technical', minutes: 25, memo: 'x' },
        { id: 'c', phase: 'tactical' },
      ]),
    ).toBe(40)
  })

  it('counts a current streak including yesterday', () => {
    const today = todayISO()
    const logs = [
      createLog({ date: today }),
      createLog({ date: addDaysISO(today, -1) }),
      createLog({ date: addDaysISO(today, -3) }),
    ]
    expect(currentStreakDays(logs)).toBe(2)
  })
})
