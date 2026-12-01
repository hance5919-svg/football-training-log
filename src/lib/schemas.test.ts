import { describe, expect, it } from 'vitest'
import { logSchema } from './schemas'

describe('logSchema', () => {
  it('treats empty optional number inputs as undefined instead of zero', () => {
    const result = logSchema.safeParse({
      kind: 'training',
      date: '2026-11-30',
      type: 'team',
      minutes: 60,
      rpe: 5,
      playedMinutes: '',
      goals: '',
      assists: '',
      condition: { sleepHours: '', fatigue: '', soreness: '', pain: false, painArea: '' },
      mind: { confidence: '', focus: '', stress: '', emotionsInput: '', memo: '' },
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.condition.fatigue).toBeUndefined()
      expect(result.data.mind.confidence).toBeUndefined()
    }
  })

  it('rejects out-of-range optional numbers when provided', () => {
    const result = logSchema.safeParse({
      kind: 'training',
      date: '2026-11-30',
      type: 'team',
      minutes: 60,
      rpe: 5,
      condition: { fatigue: 9 },
    })
    expect(result.success).toBe(false)
  })
})
