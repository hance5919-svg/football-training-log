import type { Table } from 'dexie'
import { db } from '../db/db'
import type {
  CopingPlan,
  Experiment,
  LogEntry,
  PlayerShareFile,
  TeamPlan,
  TeamShareFile,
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

async function putOrAdd<T extends { id?: number }>(table: Table<T, number>, payload: T): Promise<void> {
  if (typeof payload.id === 'number') {
    await table.put(payload)
    return
  }
  const { id: _dropped, ...record } = payload
  await table.add(record as T)
}

export async function saveLog(
  entry: Omit<LogEntry, 'id' | 'createdAt' | 'updatedAt'>,
  existing?: LogEntry,
): Promise<void> {
  await putOrAdd(db.logs, { ...entry, id: existing?.id, ...stamps(existing) })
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

export async function saveExperiment(
  exp: Omit<Experiment, 'id' | 'createdAt' | 'updatedAt'>,
  existing?: Experiment,
): Promise<void> {
  await putOrAdd(db.experiments, { ...exp, id: existing?.id, ...stamps(existing) })
}

export async function saveTeamPlan(
  plan: Omit<TeamPlan, 'id' | 'createdAt' | 'updatedAt'>,
  existing?: TeamPlan,
): Promise<void> {
  await putOrAdd(db.teamPlans, { ...plan, id: existing?.id, ...stamps(existing) })
}

/** 코치 기기: 같은 익명 코드면 최신 요약으로 교체하고, 코치 메모는 유지한다. */
export async function importTeamMember(file: PlayerShareFile): Promise<void> {
  const existing = await db.teamMembers.get(file.playerCode)
  await db.teamMembers.put({
    playerCode: file.playerCode,
    ageGroup: file.ageGroup,
    positionGroup: file.positionGroup,
    weeks: file.weeks,
    importedAt: Date.now(),
    coachAlias: existing?.coachAlias,
  })
}

export async function saveTeamSnapshot(data: TeamShareFile): Promise<void> {
  await db.teamSnapshot.put({ key: 'team', data, importedAt: Date.now() })
}
