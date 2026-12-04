import { describe, expect, it } from 'vitest'
import type { Experiment, LogEntry } from '../db/types'
import { addDaysISO, todayISO } from './date'
import { badgesFor, closedCycles, evaluateExperiment, findPendingAction, levelFor, totalXp } from './pdca'

function log(overrides: Partial<LogEntry>): LogEntry {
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

describe('PDCA helpers', () => {
  it('finds the latest unchecked next action', () => {
    const logs = [
      log({ id: 1, date: addDaysISO(todayISO(), -2), nextAction: '약한 발 패스' }),
      log({ id: 2, date: addDaysISO(todayISO(), -1), nextAction: '어깨 너머 보기' }),
    ]
    expect(findPendingAction(logs)).toEqual({ logId: 2, action: '어깨 너머 보기', date: addDaysISO(todayISO(), -1) })
  })

  it('returns null once the latest action has been checked', () => {
    const logs = [
      log({ id: 1, date: addDaysISO(todayISO(), -1), nextAction: '어깨 너머 보기' }),
      log({ id: 2, prevCheck: { action: '어깨 너머 보기', fromLogId: 1, result: 'done' } }),
    ]
    expect(findPendingAction(logs)).toBeNull()
    expect(closedCycles(logs)).toBe(1)
  })

  it('excludes the log being edited', () => {
    const logs = [log({ id: 5, nextAction: 'x' })]
    expect(findPendingAction(logs, 5)).toBeNull()
  })

  it('awards more xp for a complete cycle and computes level', () => {
    const plain = totalXp([log({})])
    const full = totalXp([log({ goal: 'g', strengths: 's', prevCheck: { action: 'a', result: 'done' } })])
    expect(full).toBeGreaterThan(plain)
    expect(levelFor(0).title).toBe('유스 새싹')
    expect(levelFor(2200).title).toBe('국가대표')
    expect(badgesFor([log({})]).find((badge) => badge.id === 'first')?.earned).toBe(true)
  })

  it('compares goal score before vs during an experiment', () => {
    const start = addDaysISO(todayISO(), -6)
    const exp: Experiment = {
      id: 1,
      title: 't',
      hypothesis: 'h',
      action: 'a',
      startDate: start,
      endDate: todayISO(),
      status: 'running',
      createdAt: 0,
      updatedAt: 0,
    }
    const logs = [
      log({ date: addDaysISO(start, -3), goalScore: 2 }),
      log({ date: start, goalScore: 4, experimentId: 1, experimentDone: true }),
      log({ date: todayISO(), goalScore: 4, experimentId: 1, experimentDone: false }),
    ]
    const result = evaluateExperiment(exp, logs)
    expect(result.goalBefore).toBe(2)
    expect(result.goalDuring).toBe(4)
    expect(result.adherence).toBe(50)
    expect(result.suggestedVerdict).toBe('better')
  })
})
