import { describe, expect, it } from 'vitest'
import type { LogEntry, TeamMemberSummary } from '../db/types'
import { addDaysISO, startOfWeekISO, todayISO } from './date'
import { buildPlayerShareFile, buildTeamShareFile, parsePlayerShareFile, percentileIn } from './share'

function log(overrides: Partial<LogEntry>): LogEntry {
  return {
    kind: 'match',
    date: todayISO(),
    type: 'team',
    minutes: 90,
    rpe: 7,
    tags: ['패스', '비밀태그'],
    condition: { fatigue: 3, painArea: '왼쪽 무릎' },
    mind: { emotions: ['불안'], confidence: 4, memo: '개인 메모' },
    opponent: '상대팀 이름',
    strengths: '잘한 점 서술',
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  }
}

describe('anonymous sharing', () => {
  it('never puts free text, names or health details into the player file', () => {
    const file = buildPlayerShareFile([log({})], { playerCode: 'P-ABCD', ageGroup: 'U15', positionGroup: 'MF', shareWellness: false })
    const json = JSON.stringify(file)
    for (const secret of ['상대팀 이름', '잘한 점 서술', '개인 메모', '왼쪽 무릎', '불안', '비밀태그']) {
      expect(json).not.toContain(secret)
    }
    expect(file.weeks).toHaveLength(8)
    const thisWeek = file.weeks[file.weeks.length - 1]
    expect(thisWeek.load).toBe(630)
    expect(thisWeek.focusAreas).toEqual({ 패스: 1 })
    expect(thisWeek.wellness).toBeUndefined()
  })

  it('includes wellness averages only with consent', () => {
    const file = buildPlayerShareFile([log({})], { playerCode: 'P-ABCD', shareWellness: true })
    expect(file.weeks[file.weeks.length - 1].wellness?.fatigueAvg).toBe(3)
  })

  it('drops unknown fields such as a real name when importing', () => {
    const file = buildPlayerShareFile([log({})], { playerCode: 'P-ABCD' })
    const tampered = JSON.stringify({ ...file, name: '홍길동', weeks: file.weeks.map((w) => ({ ...w, memo: 'x' })) })
    const parsed = parsePlayerShareFile(tampered)
    expect(JSON.stringify(parsed)).not.toContain('홍길동')
    expect(JSON.stringify(parsed)).not.toContain('memo')
  })

  it('refuses team averages with fewer than 3 players and hides order', () => {
    const lastWeek = startOfWeekISO(addDaysISO(todayISO(), -7))
    const member = (code: string, load: number): TeamMemberSummary => ({
      playerCode: code,
      importedAt: 0,
      coachAlias: '등번호 10',
      weeks: [{ weekStart: lastWeek, sessions: 5, minutes: 400, load, rpeAvg: 5, goalScoreAvg: 3, reflectionRate: 80, actionDoneRate: 50, focusAreas: {} }],
    })
    expect(() => buildTeamShareFile([member('P-AAAA', 2000), member('P-BBBB', 1500)], undefined)).toThrow()
    const team = buildTeamShareFile([member('P-AAAA', 2040), member('P-BBBB', 1460), member('P-CCCC', 1800)], undefined)
    expect(team.loadDistribution).toEqual([1500, 1800, 2000])
    expect(JSON.stringify(team)).not.toContain('P-AAAA')
    expect(JSON.stringify(team)).not.toContain('등번호')
    expect(team.averages.weeklyMinutes).toBe(400)
  })

  it('computes percentile within the team distribution', () => {
    expect(percentileIn([1000, 2000, 3000], 2500)).toBe(67)
    expect(percentileIn([1000, 2000, 3000], 500)).toBe(0)
  })
})
