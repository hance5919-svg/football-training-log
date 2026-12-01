import Dexie, { type Table } from 'dexie'
import type {
  CopingPlan,
  LogEntry,
  MindGoal,
  MindHabit,
  MindsetRoutine,
  Profile,
  ScheduleItem,
  TacticNote,
  WeeklyReview,
} from './types'

export class FootballLogDB extends Dexie {
  profile!: Table<Profile, string>
  logs!: Table<LogEntry, number>
  tacticNotes!: Table<TacticNote, number>
  mindsetRoutines!: Table<MindsetRoutine, number>
  weeklyReviews!: Table<WeeklyReview, number>
  schedules!: Table<ScheduleItem, number>
  copingPlans!: Table<CopingPlan, number>
  mindGoals!: Table<MindGoal, number>
  mindHabits!: Table<MindHabit, number>

  constructor() {
    super('football-training-log')
    this.version(1).stores({
      profile: 'key',
      logs: '++id, kind, date, *tags',
      tacticNotes: '++id, date, entryId, *tags',
      mindsetRoutines: '++id, kind, active',
      weeklyReviews: '++id, weekStart',
    })
    this.version(2).stores({
      schedules: '++id, date, kind, done',
    })
    this.version(3).stores({
      copingPlans: '++id',
      mindGoals: '++id',
      mindHabits: '++id, date, label',
    })
  }
}

export const db = new FootballLogDB()
