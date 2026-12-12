export type EntryKind = 'training' | 'match'
export type TrainingType = 'team' | 'individual' | 'tactical' | 'gym' | 'recovery'
export type MatchResult = 'win' | 'draw' | 'loss'

export interface Condition {
  sleepHours?: number
  fatigue?: number
  soreness?: number
  pain?: boolean
  painArea?: string
}

export interface MindCheck {
  confidence?: number
  focus?: number
  stress?: number
  arousal?: number
  emotions: string[]
  memo?: string
}

export type TrainingPhase = 'warmup' | 'physical' | 'technical' | 'tactical' | 'scrimmage' | 'cooldown'

export interface TrainingSegment {
  id: string
  phase: TrainingPhase
  minutes?: number
  intensity?: number
  memo?: string
  handwriting?: string
  boardVector?: BoardVector
}

export type MatchHalf = 'first' | 'second'
export type MatchSceneCategory = 'attack' | 'defense' | 'transition' | 'setpiece'
export type MatchSceneResult = 'success' | 'fail'

export interface MatchScene {
  id: string
  half: MatchHalf
  minute?: number
  category: MatchSceneCategory
  actions: string[]
  result?: MatchSceneResult
  memo?: string
  boardVector?: BoardVector
}

export interface LogEntry {
  id?: number
  kind: EntryKind
  date: string
  title?: string
  type: TrainingType
  minutes: number
  rpe: number
  opponent?: string
  result?: MatchResult
  playedMinutes?: number
  position?: string
  goals?: number
  assists?: number
  content?: string
  segments?: TrainingSegment[]
  scenes?: MatchScene[]
  boardVector?: BoardVector
  boardThumb?: string
  handwriting?: Record<string, string>
  strengths?: string
  improvements?: string
  nextAction?: string
  coachFeedback?: string
  tags: string[]
  condition: Condition
  mind: MindCheck
  videoUrl?: string
  selfAssessment?: string
  createdAt: number
  updatedAt: number
}

export interface BoardPoint {
  x: number
  y: number
}

export interface BoardStroke {
  id: string
  kind: 'pen' | 'highlighter'
  color: string
  width: number
  points: BoardPoint[]
}

export interface BoardArrow {
  id: string
  kind: 'pass' | 'run' | 'move'
  color: string
  width: number
  from: BoardPoint
  to: BoardPoint
}

export type BoardTeam = 'ours' | 'opponent'

export interface BoardPlayer {
  id: string
  number?: string
  name?: string
  x: number
  y: number
  color: string
  team?: BoardTeam
}

export interface BoardText {
  id: string
  text: string
  x: number
  y: number
  color: string
  size: number
}

export type BoardMode = 'full' | 'half'

export interface BoardVector {
  mode: BoardMode
  players: BoardPlayer[]
  strokes: BoardStroke[]
  arrows: BoardArrow[]
  texts: BoardText[]
}

export interface TacticNote {
  id?: number
  entryId?: number
  date: string
  title: string
  category: string
  formation: string
  opponentFormation?: string
  situation?: string
  principle?: string
  unitRole?: string
  myRole?: string
  goodScene?: string
  problemScene?: string
  nextAction?: string
  tags: string[]
  boardVector?: BoardVector
  boardImage?: string
  boardThumb?: string
  handwriting?: Record<string, string>
  createdAt: number
  updatedAt: number
}

export type RoutineKind = 'routine' | 'reset'

export interface MindsetRoutine {
  id?: number
  kind: RoutineKind
  title: string
  cue?: string
  steps: string[]
  checklist: string[]
  visualization?: string
  breathing?: string
  active?: boolean
  order?: number
  practiceLog?: number[]
  createdAt: number
  updatedAt: number
}

export interface CopingPlan {
  id?: number
  situation: string
  action: string
  createdAt: number
  updatedAt: number
}

export interface MindGoal {
  id?: number
  title: string
  weeklyTargetCount?: number
  practiceLog?: number[]
  createdAt: number
  updatedAt: number
}

export interface MindHabit {
  id?: number
  date: string
  label: string
  createdAt: number
}

export interface Profile {
  key: 'me'
  name: string
  position: string
  team: string
  foot?: string
  weeklyTargetMinutes: number
  weeklyTargetCount: number
  arousalMin?: number
  arousalMax?: number
  benchWeeklyMinutes?: number
  benchWeeklyLoad?: number
  theme?: 'ricotta' | 'raven' | 'butterscotch' | 'storm' | 'desert' | 'polar'
  createdAt: number
  updatedAt: number
}

export interface WeeklyReview {
  id?: number
  weekStart: string
  wins: string
  improvements: string
  nextFocus: string
  mindPlan: string
  createdAt: number
  updatedAt: number
}

export interface ScheduleItem {
  id?: number
  date: string
  kind: 'training' | 'match'
  title: string
  time?: string
  opponent?: string
  location?: string
  notes?: string
  done?: boolean
  createdAt: number
  updatedAt: number
}

export interface ExportData {
  schemaVersion: 1
  exportedAt: string
  profile?: Profile
  logs: LogEntry[]
  tacticNotes: TacticNote[]
  mindsetRoutines: MindsetRoutine[]
  weeklyReviews: WeeklyReview[]
  schedules?: ScheduleItem[]
  copingPlans?: CopingPlan[]
  mindGoals?: MindGoal[]
  mindHabits?: MindHabit[]
}
