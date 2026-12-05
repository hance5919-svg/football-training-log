import type { Experiment, ExperimentVerdict, LogEntry } from '../db/types'
import { addDaysISO, todayISO } from './date'
import { currentStreakDays } from './stats'

/** 공유 요약에서도 쓰는 미리 정해진 훈련 주제 (자유 서술 대신 고르기만) */
export const FOCUS_AREAS = [
  '패스',
  '퍼스트터치',
  '드리블',
  '슈팅',
  '스캐닝',
  '1대1 수비',
  '헤딩',
  '전술 이해',
  '세트피스',
  '스피드',
  '체력',
  '멘탈',
] as const

/** 회고 칩: 유소년이 빈칸 앞에서 막히지 않게 고를 수 있는 예시 문장 */
export const GOOD_CHIPS = ['패스가 정확했다', '먼저 말하고 소통했다', '끝까지 뛰었다', '실수 후 바로 리셋했다', '첫 터치가 좋았다']
export const IMPROVE_CHIPS = ['고개 들고 주변 보기', '약한 발 사용', '수비 전환 속도', '슈팅 정확도', '집중력 유지']
export const NEXT_CHIPS = ['공 받기 전 어깨 너머 2번 보기', '약한 발 패스 20개', '실수 후 3초 안에 리셋', '훈련 전 목표 1개 말하기']

function byRecent(a: LogEntry, b: LogEntry): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1
  return (b.createdAt ?? 0) - (a.createdAt ?? 0)
}

export interface PendingAction {
  logId: number
  action: string
  date: string
}

/**
 * Check 대상: 가장 최근 기록의 '다음 행동' 중 아직 검증되지 않은 것.
 * 수정 중인 기록(excludeId)은 제외한다.
 */
export function findPendingAction(logs: LogEntry[], excludeId?: number): PendingAction | null {
  const checked = new Set(logs.map((log) => log.prevCheck?.fromLogId).filter((id): id is number => typeof id === 'number'))
  const sorted = [...logs].filter((log) => log.id !== excludeId).sort(byRecent)
  for (const log of sorted) {
    if (!log.nextAction?.trim() || typeof log.id !== 'number') continue
    if (checked.has(log.id)) return null
    return { logId: log.id, action: log.nextAction.trim(), date: log.date }
  }
  return null
}

export function hasReflection(log: LogEntry): boolean {
  return Boolean(log.strengths?.trim() || log.improvements?.trim() || log.nextAction?.trim())
}

/** Plan(목표) → Do(기록) → Check(다음 기록에서 검증) 까지 닫힌 사이클 수 */
export function closedCycles(logs: LogEntry[]): number {
  return logs.filter((log) => log.prevCheck && log.prevCheck.fromLogId !== undefined).length
}

export function actionDoneRate(logs: LogEntry[]): number | null {
  const checks = logs.map((log) => log.prevCheck).filter(Boolean)
  if (checks.length === 0) return null
  const score = checks.reduce((sum, check) => sum + (check!.result === 'done' ? 1 : check!.result === 'partly' ? 0.5 : 0), 0)
  return Math.round((score / checks.length) * 100)
}

// ---------- 성장 레벨과 배지 (기록 자체가 즐겁도록) ----------

export function xpForLog(log: LogEntry): number {
  let xp = 10
  if (log.goal?.trim()) xp += 5
  if (hasReflection(log)) xp += 5
  if (log.prevCheck) xp += log.prevCheck.result === 'done' ? 10 : 5
  if (log.experimentDone) xp += 5
  return xp
}

/** mentalCount: 멘탈 습관 체크·루틴 실천 횟수 (각 3 XP) */
export function totalXp(logs: LogEntry[], experiments: Experiment[] = [], mentalCount = 0): number {
  const logXp = logs.reduce((sum, log) => sum + xpForLog(log), 0)
  const expXp = experiments.filter((exp) => exp.status === 'done').length * 30
  return logXp + expXp + mentalCount * 3
}

export const LEVELS = [
  { min: 0, title: '유스 새싹', emoji: '🌱' },
  { min: 150, title: '유스 주전', emoji: '⚽' },
  { min: 400, title: '연령별 대표 후보', emoji: '🎯' },
  { min: 800, title: '프로 2군', emoji: '🏟️' },
  { min: 1400, title: '프로 1군', emoji: '🔥' },
  { min: 2200, title: '국가대표', emoji: '🇰🇷' },
  { min: 3500, title: '레전드', emoji: '🏆' },
]

export function levelFor(xp: number) {
  let index = 0
  LEVELS.forEach((level, i) => {
    if (xp >= level.min) index = i
  })
  const current = LEVELS[index]
  const next = LEVELS[index + 1]
  const progress = next ? Math.round(((xp - current.min) / (next.min - current.min)) * 100) : 100
  return { ...current, level: index + 1, next, progress }
}

export interface BadgeState {
  id: string
  emoji: string
  title: string
  description: string
  earned: boolean
}

export function badgesFor(logs: LogEntry[], experiments: Experiment[] = []): BadgeState[] {
  const streak = currentStreakDays(logs)
  const cycles = closedCycles(logs)
  const doneChecks = logs.filter((log) => log.prevCheck?.result === 'done').length
  const reflections = logs.filter(hasReflection).length
  const doneExperiments = experiments.filter((exp) => exp.status === 'done').length
  return [
    { id: 'first', emoji: '✍️', title: '첫 기록', description: '첫 훈련일지를 작성했어요', earned: logs.length >= 1 },
    { id: 'streak3', emoji: '🔥', title: '3일 연속', description: '3일 연속 기록', earned: streak >= 3 },
    { id: 'streak7', emoji: '🌟', title: '7일 연속', description: '7일 연속 기록', earned: streak >= 7 },
    { id: 'reflect10', emoji: '🪞', title: '회고 10회', description: '잘한 점·보완점을 10번 적었어요', earned: reflections >= 10 },
    { id: 'cycle1', emoji: '🔁', title: '첫 PDCA', description: '다음 행동을 다음 훈련에서 검증했어요', earned: cycles >= 1 },
    { id: 'cycle10', emoji: '♻️', title: 'PDCA 10회', description: '목표→기록→회고→검증 10바퀴', earned: cycles >= 10 },
    { id: 'doer5', emoji: '✅', title: '실천왕', description: '다음 행동을 5번 완전히 실천', earned: doneChecks >= 5 },
    { id: 'lab1', emoji: '🧪', title: '첫 실험 완료', description: '훈련 개선 실험을 끝까지 검증했어요', earned: doneExperiments >= 1 },
    { id: 'logs50', emoji: '📚', title: '노트 50장', description: '기록 50개 (나카무라 슌스케처럼!)', earned: logs.length >= 50 },
  ]
}

// ---------- 훈련 개선 실험 검증 ----------

export interface ExperimentResult {
  logsDuring: number
  adherence: number | null
  goalBefore: number | null
  goalDuring: number | null
  rpeBefore: number | null
  rpeDuring: number | null
  suggestedVerdict: ExperimentVerdict | null
}

function avg(values: Array<number | undefined>): number | null {
  const nums = values.filter((value): value is number => typeof value === 'number')
  if (nums.length === 0) return null
  return Math.round((nums.reduce((sum, value) => sum + value, 0) / nums.length) * 10) / 10
}

function daysBetween(start: string, end: string): number {
  return Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1)
}

/** 실험 기간 vs 실험 직전 같은 길이 기간의 목표 달성도를 비교한다. */
export function evaluateExperiment(exp: Experiment, logs: LogEntry[]): ExperimentResult {
  const end = exp.endDate < todayISO() ? exp.endDate : todayISO()
  const length = daysBetween(exp.startDate, exp.endDate)
  const beforeStart = addDaysISO(exp.startDate, -length)
  const during = logs.filter((log) => log.date >= exp.startDate && log.date <= end)
  const before = logs.filter((log) => log.date >= beforeStart && log.date < exp.startDate)
  const tracked = during.filter((log) => log.experimentId === exp.id)
  const adherence = tracked.length ? Math.round((tracked.filter((log) => log.experimentDone).length / tracked.length) * 100) : null
  const goalBefore = avg(before.map((log) => log.goalScore))
  const goalDuring = avg(during.map((log) => log.goalScore))
  let suggestedVerdict: ExperimentVerdict | null = null
  if (goalBefore !== null && goalDuring !== null) {
    const diff = goalDuring - goalBefore
    suggestedVerdict = diff >= 0.3 ? 'better' : diff <= -0.3 ? 'worse' : 'same'
  }
  return {
    logsDuring: during.length,
    adherence,
    goalBefore,
    goalDuring,
    rpeBefore: avg(before.map((log) => log.rpe)),
    rpeDuring: avg(during.map((log) => log.rpe)),
    suggestedVerdict,
  }
}

export function activeExperiment(experiments: Experiment[], date = todayISO()): Experiment | undefined {
  return experiments.find((exp) => exp.status === 'running' && exp.startDate <= date && exp.endDate >= date)
}

export const VERDICT_LABEL: Record<ExperimentVerdict, string> = {
  better: '효과 있음 → 습관으로 유지',
  same: '차이 없음 → 방법 바꿔 재실험',
  worse: '나빠짐 → 중단하고 원인 찾기',
}
