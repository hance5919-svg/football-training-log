import { describe, expect, it } from 'vitest'
import { addDaysISO, formatDuration, startOfWeekISO } from './date'

describe('date helpers', () => {
  it('returns Monday for a given week', () => {
    expect(startOfWeekISO('2026-11-25')).toBe('2026-11-23')
  })

  it('adds days across month boundaries', () => {
    expect(addDaysISO('2026-11-30', 1)).toBe('2026-12-01')
  })

  it('formats minutes as hours and minutes', () => {
    expect(formatDuration(45)).toBe('45분')
    expect(formatDuration(60)).toBe('1시간')
    expect(formatDuration(95)).toBe('1시간 35분')
  })
})
