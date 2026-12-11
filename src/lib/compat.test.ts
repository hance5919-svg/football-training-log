import { describe, expect, it } from 'vitest'
import type { ExportData, LogEntry } from '../db/types'
import { emptyBoard, hasBoardContent } from './board'
import { logsToCsv } from './backup'
import { parseHandwriting, serializeHandwriting, strokeToSvgPath } from './handwriting'
import { logSchema } from './schemas'

describe('v1.0 data compatibility', () => {
  it('parses v1.0 training and match logs without new optional fields', () => {
    const v1Training = logSchema.safeParse({
      kind: 'training',
      date: '2026-12-01',
      title: 'v1.0 팀 훈련',
      type: 'team',
      minutes: 90,
      rpe: 7,
      condition: { pain: false },
      mind: { emotionsInput: '집중' },
    })
    expect(v1Training.success).toBe(true)

    const v12Tactical = logSchema.safeParse({
      kind: 'training',
      date: '2026-12-11',
      title: '전술 훈련',
      type: 'tactical',
      minutes: 60,
      rpe: 6,
      condition: { pain: false },
      mind: {},
    })
    expect(v12Tactical.success).toBe(true)
  })

  it('exports v1.0 ExportData logs to CSV and handles empty/non-empty boards', () => {
    const v1Log: LogEntry = {
      id: 1,
      kind: 'match',
      date: '2026-12-01',
      title: '주말리그',
      type: 'team',
      minutes: 90,
      rpe: 8,
      opponent: 'OO고',
      result: 'win',
      tags: ['빌드업'],
      condition: { pain: false },
      mind: { emotions: ['차분함'] },
      createdAt: 1000,
      updatedAt: 1000,
    }
    const v1Backup: ExportData = {
      schemaVersion: 1,
      exportedAt: '2026-12-01T00:00:00.000Z',
      logs: [v1Log],
      tacticNotes: [],
      mindsetRoutines: [],
      weeklyReviews: [],
    }
    const csv = logsToCsv(v1Backup.logs)
    expect(csv).toContain('주말리그')
    expect(hasBoardContent(emptyBoard())).toBe(false)
    expect(
      hasBoardContent({
        ...emptyBoard(),
        strokes: [{ id: 's1', kind: 'pen', color: '#000', width: 2, points: [{ x: 0.1, y: 0.1 }] }],
      }),
    ).toBe(true)
  })

  it('serializes compact vector handwriting and keeps legacy data:image compatibility', () => {
    const encoded = serializeHandwriting([[0, 3, 10, 20, 40, 60]])
    expect(encoded?.startsWith('v1:')).toBe(true)
    const parsedVec = parseHandwriting(encoded)
    expect(parsedVec?.kind).toBe('vector')
    if (parsedVec?.kind === 'vector') {
      expect(strokeToSvgPath(parsedVec.strokes[0])).toBe('M 10 20 L 40 60')
    }

    const legacyImg = parseHandwriting('data:image/png;base64,AAAA')
    expect(legacyImg).toEqual({ kind: 'image', src: 'data:image/png;base64,AAAA' })
  })
})
