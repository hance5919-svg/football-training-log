export type EntryKind = 'training' | 'match'
export type TrainingType = 'team' | 'individual' | 'gym' | 'recovery'
export type MatchResult = 'win' | 'draw' | 'loss'

/**
 * 컨디션은 1~5 자기평가 점수만 저장한다.
 * 통증 부위·병명 같은 건강 상세정보는 민감정보라 저장하지 않는다.
 * (painArea 는 예전 데이터 호환용으로만 남아 있고, v4 마이그레이션에서 지워진다.)
 */
export interface Condition {
  sleepHours?: number
  fatigue?: number
  soreness?: number
  pain?: boolean
  /** @deprecated 민감정보. 더 이상 저장하지 않는다. */
  painArea?: string
}

/** 지난 기록의 '다음 행동'을 이번에 실천했는지 검증(Check) */
export type ActionCheck = 'done' | 'partly' | 'not'

export interface PdcaCheck {
  /** 지난 기록에서 가져온 다음 행동 문장 */
  action: string
  /** 그 다음 행동을 적은 기록 id */
  fromLogId?: number
  result: ActionCheck
  /** 효과가 있었나 1~5 */
  effect?: number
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
  strengths?: string
  improvements?: string
  nextAction?: string
  coachFeedback?: string
  tags: string[]
  condition: Condition
  mind: MindCheck
  videoUrl?: string
  selfAssessment?: string
  /** Plan: 이번 훈련에서 노릴 목표 한 가지 */
  goal?: string
  /** Do 결과: 목표 달성도 1~5 */
  goalScore?: number
  /** Check: 지난번 다음 행동 실천 검증 */
  prevCheck?: PdcaCheck
  /** 진행 중인 훈련 개선 실험 id, 실천 여부 */
  experimentId?: number
  experimentDone?: boolean
  /** 빠른 기록으로 작성됐는지 */
  quick?: boolean
  createdAt: number
  updatedAt: number
}

/**
 * Act: 회고에서 나온 개선 아이디어를 정해진 기간 동안 시험하고 검증하는 '훈련 개선 실험'.
 * 예) "패스 전에 어깨 너머 보기 2회" 를 2주 동안 → 목표 달성도가 오르는지 확인.
 */
export type ExperimentStatus = 'running' | 'done'
export type ExperimentVerdict = 'better' | 'same' | 'worse'

export interface Experiment {
  id?: number
  title: string
  /** 만약 ~하면 ~가 좋아질 것이다 */
  hypothesis: string
  /** 매 훈련에서 실천할 행동 */
  action: string
  startDate: string
  endDate: string
  status: ExperimentStatus
  verdict?: ExperimentVerdict
  learning?: string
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

export type AppRole = 'player' | 'coach'
export type AgeGroup = 'U12' | 'U15' | 'U18' | 'adult'
/** 공유 파일에는 세부 포지션 대신 큰 분류만 넣는다 */
export type PositionGroup = 'GK' | 'DF' | 'MF' | 'FW'

export interface Profile {
  key: 'me'
  /** 화면 표시용 닉네임. 기기 밖으로 공유되지 않는다. */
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
  role?: AppRole
  ageGroup?: AgeGroup
  positionGroup?: PositionGroup
  /** 팀 공유용 익명 코드 (예: P-7K3Q). 실명 대신 사용 */
  playerCode?: string
  /** 공유 파일에 멘탈·컨디션 주간 평균을 포함할지 (기본: 포함 안 함) */
  shareWellness?: boolean
  /** 팀 공유 서버 주소 (비우면 앱과 같은 주소의 /api) */
  serverUrl?: string
  /** 팀 코드 (예: T-AB12CD). 선수·코치 모두 사용 */
  teamCode?: string
  /** 코치 전용 비밀 키. 이 기기에만 저장 */
  coachKey?: string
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

/** 선수 → 코치: 익명 주간 요약 (자유 서술, 실명, 날짜 단위 기록 없음) */
export interface WeeklyShareStat {
  weekStart: string
  sessions: number
  minutes: number
  load: number
  rpeAvg: number | null
  goalScoreAvg: number | null
  /** 회고(잘한 점/보완점/다음 행동) 작성 비율 0~100 */
  reflectionRate: number
  /** 다음 행동 실천 비율 0~100 (검증한 기록 기준) */
  actionDoneRate: number | null
  /** 미리 정해진 훈련 주제 태그별 횟수 */
  focusAreas: Record<string, number>
  /** 선수가 공유 동의 시에만 포함 */
  wellness?: {
    fatigueAvg: number | null
    sorenessAvg: number | null
    confidenceAvg: number | null
    focusAvg: number | null
    stressAvg: number | null
  }
}

export interface PlayerShareFile {
  format: 'ftl-player-summary'
  version: 1
  playerCode: string
  ageGroup?: AgeGroup
  positionGroup?: PositionGroup
  generatedWeek: string
  weeks: WeeklyShareStat[]
}

/** 코치 기기에 보관되는 선수 요약 (코치만 보는 메모 포함 가능) */
export interface TeamMemberSummary {
  playerCode: string
  ageGroup?: AgeGroup
  positionGroup?: PositionGroup
  weeks: WeeklyShareStat[]
  importedAt: number
  /** 코치 기기에만 저장되는 메모 (예: 등번호). 어떤 파일로도 내보내지 않는다. */
  coachAlias?: string
}

export interface TeamPlanBlock {
  id: string
  day: string
  theme: string
  minutes: number
  intensity: number
  note?: string
}

/** 코치가 설계한 팀 주간 계획 */
export interface TeamPlan {
  id?: number
  weekStart: string
  focus: string[]
  targetLoadMin?: number
  targetLoadMax?: number
  blocks: TeamPlanBlock[]
  mentalTheme?: string
  createdAt: number
  updatedAt: number
}

/** 코치 → 선수: 팀 평균(3명 이상일 때만)과 이번 주 팀 계획 */
export interface TeamShareFile {
  format: 'ftl-team-summary'
  version: 1
  generatedWeek: string
  playerCount: number
  ageGroup?: AgeGroup
  averages: {
    weeklyMinutes: number
    weeklyLoad: number
    weeklySessions: number
    goalScoreAvg: number | null
    reflectionRate: number
  }
  /** 선수별 값의 분포(정렬된 4주 평균 주간 부하). 누가 누구인지 알 수 없게 코드 없이 숫자만. */
  loadDistribution: number[]
  plan?: Omit<TeamPlan, 'id' | 'createdAt' | 'updatedAt'>
}

/** 선수 기기에 보관되는 팀 정보 (가장 최근 것 1개) */
export interface TeamSnapshot {
  key: 'team'
  data: TeamShareFile
  importedAt: number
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
  experiments?: Experiment[]
  teamPlans?: TeamPlan[]
}
