import { db } from '../db/db'
import type { ExportData, LogEntry } from '../db/types'
import { downloadTextFile } from './utils'

export async function exportAllData(): Promise<ExportData> {
  const [profile, logs, tacticNotes, mindsetRoutines, weeklyReviews, schedules, copingPlans, mindGoals, mindHabits] = await Promise.all([
    db.profile.get('me'),
    db.logs.toArray(),
    db.tacticNotes.toArray(),
    db.mindsetRoutines.toArray(),
    db.weeklyReviews.toArray(),
    db.schedules.toArray(),
    db.copingPlans.toArray(),
    db.mindGoals.toArray(),
    db.mindHabits.toArray(),
  ])
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    profile,
    logs,
    tacticNotes,
    mindsetRoutines,
    weeklyReviews,
    schedules,
    copingPlans,
    mindGoals,
    mindHabits,
  }
}

export async function downloadBackup(): Promise<void> {
  const data = await exportAllData()
  const filename = `football-training-log-backup-${new Date().toISOString().slice(0, 10)}.json`
  downloadTextFile(filename, JSON.stringify(data, null, 2))
}

export async function restoreBackup(raw: string): Promise<void> {
  const parsed = JSON.parse(raw) as ExportData
  if (parsed.schemaVersion !== 1) {
    throw new Error('지원하지 않는 백업 형식입니다.')
  }
  await db.transaction(
    'rw',
    [db.profile, db.logs, db.tacticNotes, db.mindsetRoutines, db.weeklyReviews, db.schedules, db.copingPlans, db.mindGoals, db.mindHabits],
    async () => {
      await Promise.all([
        db.profile.clear(),
        db.logs.clear(),
        db.tacticNotes.clear(),
        db.mindsetRoutines.clear(),
        db.weeklyReviews.clear(),
        db.schedules.clear(),
        db.copingPlans.clear(),
        db.mindGoals.clear(),
        db.mindHabits.clear(),
      ])
      if (parsed.profile) await db.profile.put(parsed.profile)
      if (parsed.logs.length) await db.logs.bulkAdd(parsed.logs)
      if (parsed.tacticNotes.length) await db.tacticNotes.bulkAdd(parsed.tacticNotes)
      if (parsed.mindsetRoutines.length) await db.mindsetRoutines.bulkAdd(parsed.mindsetRoutines)
      if (parsed.weeklyReviews.length) await db.weeklyReviews.bulkAdd(parsed.weeklyReviews)
      if (parsed.schedules?.length) await db.schedules.bulkAdd(parsed.schedules)
      if (parsed.copingPlans?.length) await db.copingPlans.bulkAdd(parsed.copingPlans)
      if (parsed.mindGoals?.length) await db.mindGoals.bulkAdd(parsed.mindGoals)
      if (parsed.mindHabits?.length) await db.mindHabits.bulkAdd(parsed.mindHabits)
    },
  )
}

export function logsToCsv(logs: LogEntry[]): string {
  const headers = [
    'date',
    'kind',
    'type',
    'title',
    'minutes',
    'rpe',
    'load',
    'opponent',
    'result',
    'playedMinutes',
    'position',
    'goals',
    'assists',
    'tags',
    'sleepHours',
    'fatigue',
    'soreness',
    'pain',
    'painArea',
    'confidence',
    'focus',
    'stress',
    'content',
    'strengths',
    'improvements',
    'nextAction',
    'coachFeedback',
  ]
  const escape = (value: unknown): string => {
    const text = value === null || value === undefined ? '' : String(value)
    return `"${text.replace(/"/g, '""')}"`
  }
  const rows = logs.map((log) =>
    [
      log.date,
      log.kind,
      log.type,
      log.title ?? '',
      log.minutes,
      log.rpe,
      Math.round(log.minutes * log.rpe),
      log.opponent ?? '',
      log.result ?? '',
      log.playedMinutes ?? '',
      log.position ?? '',
      log.goals ?? '',
      log.assists ?? '',
      log.tags.join('|'),
      log.condition.sleepHours ?? '',
      log.condition.fatigue ?? '',
      log.condition.soreness ?? '',
      log.condition.pain ? 'yes' : 'no',
      log.condition.painArea ?? '',
      log.mind.confidence ?? '',
      log.mind.focus ?? '',
      log.mind.stress ?? '',
      log.content ?? '',
      log.strengths ?? '',
      log.improvements ?? '',
      log.nextAction ?? '',
      log.coachFeedback ?? '',
    ]
      .map(escape)
      .join(','),
  )
  return [headers.join(','), ...rows].join('\n')
}

export async function downloadCsvBackup(): Promise<void> {
  const logs = await db.logs.toArray()
  const csv = logsToCsv(logs)
  const filename = `football-training-log-${new Date().toISOString().slice(0, 10)}.csv`
  downloadTextFile(filename, csv, 'text/csv;charset=utf-8')
}
