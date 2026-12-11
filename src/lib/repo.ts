import type { Table } from 'dexie'
import { db } from '../db/db'
import type {
  CopingPlan,
  LogEntry,
  MindGoal,
  MindsetRoutine,
  Profile,
  ScheduleItem,
  TacticNote,
  WeeklyReview,
} from '../db/types'

interface Timestamps {
  createdAt: number
  updatedAt: number
}

function stamps(existing?: { createdAt?: number }): Timestamps {
  const now = Date.now()
  return {
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
}

async function putOrAdd<T extends { id?: number }>(table: Table<T, number>, payload: T): Promise<number> {
  if (typeof payload.id === 'number') {
    await table.put(payload)
    return payload.id
  }
  const { id: _dropped, ...record } = payload
  return table.add(record as T)
}

export async function saveLog(
  entry: Omit<LogEntry, 'id' | 'createdAt' | 'updatedAt'>,
  existing?: LogEntry,
): Promise<number> {
  return putOrAdd(db.logs, { ...entry, id: existing?.id, ...stamps(existing) })
}

export async function saveTacticNote(
  note: Omit<TacticNote, 'id' | 'createdAt' | 'updatedAt'>,
  existing?: TacticNote,
): Promise<void> {
  await putOrAdd(db.tacticNotes, { ...note, id: existing?.id, ...stamps(existing) })
}

export async function saveRoutine(
  routine: Omit<MindsetRoutine, 'id' | 'createdAt' | 'updatedAt'>,
  existing?: MindsetRoutine,
): Promise<void> {
  await putOrAdd(db.mindsetRoutines, { ...routine, id: existing?.id, ...stamps(existing) })
}

export async function saveWeeklyReview(
  review: Omit<WeeklyReview, 'id' | 'createdAt' | 'updatedAt'>,
  existing?: WeeklyReview,
): Promise<void> {
  await putOrAdd(db.weeklyReviews, { ...review, id: existing?.id, ...stamps(existing) })
}

export async function addSchedule(item: Omit<ScheduleItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
  await putOrAdd(db.schedules, { ...item, ...stamps() })
}

export async function updateSchedule(
  id: number,
  patch: Partial<Omit<ScheduleItem, 'id' | 'createdAt' | 'updatedAt'>>,
): Promise<void> {
  await db.schedules.update(id, { ...patch, updatedAt: Date.now() })
}

export async function saveCopingPlan(
  plan: Omit<CopingPlan, 'id' | 'createdAt' | 'updatedAt'>,
  existing?: CopingPlan,
): Promise<void> {
  await putOrAdd(db.copingPlans, { ...plan, id: existing?.id, ...stamps(existing) })
}

export async function saveMindGoal(
  goal: Omit<MindGoal, 'id' | 'createdAt' | 'updatedAt'>,
  existing?: MindGoal,
): Promise<void> {
  await putOrAdd(db.mindGoals, { ...goal, id: existing?.id, ...stamps(existing) })
}

/** 하루 마인드 습관 체크 토글. 반환값: 체크됐으면 true, 해제면 false */
export async function toggleMindHabit(date: string, label: string): Promise<boolean> {
  const existing = await db.mindHabits
    .where('date')
    .equals(date)
    .filter((item) => item.label === label)
    .first()
  if (existing?.id) {
    await db.mindHabits.delete(existing.id)
    return false
  }
  await putOrAdd(db.mindHabits, { date, label, ...stamps() })
  return true
}

export async function saveProfile(
  profile: Omit<Profile, 'createdAt' | 'updatedAt'>,
  existing?: Profile,
): Promise<void> {
  await db.profile.put({ ...profile, ...stamps(existing) })
}
