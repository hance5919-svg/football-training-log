import Dexie, { type Table } from 'dexie'
import type {
  CopingPlan,
  Experiment,
  LogEntry,
  MindGoal,
  MindHabit,
  MindsetRoutine,
  Profile,
  ScheduleItem,
  TacticNote,
  TeamMemberSummary,
  TeamPlan,
  TeamSnapshot,
  WeeklyReview,
} from './types'
import { dexieOptions } from '~dexie-options'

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
  experiments!: Table<Experiment, number>
  teamMembers!: Table<TeamMemberSummary, string>
  teamPlans!: Table<TeamPlan, number>
  teamSnapshot!: Table<TeamSnapshot, string>

  constructor() {
    super('football-training-log', dexieOptions)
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
    this.version(4)
      .stores({
        experiments: '++id, status, startDate',
        teamMembers: 'playerCode',
        teamPlans: '++id, weekStart',
        teamSnapshot: 'key',
      })
      .upgrade(async (tx) => {
        // 민감정보 정리: 통증 부위 같은 건강 상세 메모는 저장하지 않는다.
        await tx
          .table('logs')
          .toCollection()
          .modify((log: { condition?: { painArea?: string } }) => {
            if (log.condition && 'painArea' in log.condition) delete log.condition.painArea
          })
      })
  }
}

export const db = new FootballLogDB()
