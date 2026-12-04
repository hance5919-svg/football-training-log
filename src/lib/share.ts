import type {
  AgeGroup,
  LogEntry,
  PlayerShareFile,
  PositionGroup,
  Profile,
  TeamMemberSummary,
  TeamPlan,
  TeamShareFile,
  WeeklyShareStat,
} from '../db/types'
import { addDaysISO, startOfWeekISO, todayISO } from './date'
import { actionDoneRate, FOCUS_AREAS, hasReflection } from './pdca'
import { calcLoad } from './stats'

/** 팀 평균은 최소 이 인원 이상일 때만 만든다 (누군지 추정할 수 없도록) */
export const MIN_TEAM_SIZE = 3
export const SHARE_WEEKS = 8

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generatePlayerCode(): string {
  const bytes = new Uint8Array(4)
  crypto.getRandomValues(bytes)
  return `P-${[...bytes].map((byte) => CODE_CHARS[byte % CODE_CHARS.length]).join('')}`
}

const AGE_GROUPS: AgeGroup[] = ['U12', 'U15', 'U18', 'adult']
const POSITION_GROUPS: PositionGroup[] = ['GK', 'DF', 'MF', 'FW']

function avg(values: Array<number | undefined>): number | null {
  const nums = values.filter((value): value is number => typeof value === 'number' && !Number.isNaN(value))
  if (nums.length === 0) return null
  return Math.round((nums.reduce((sum, value) => sum + value, 0) / nums.length) * 10) / 10
}

export function weeklyShareStat(logs: LogEntry[], weekStart: string, includeWellness: boolean): WeeklyShareStat {
  const week = logs.filter((log) => startOfWeekISO(log.date) === weekStart)
  const focusAreas: Record<string, number> = {}
  for (const log of week) {
    for (const tag of log.tags) {
      if ((FOCUS_AREAS as readonly string[]).includes(tag)) focusAreas[tag] = (focusAreas[tag] ?? 0) + 1
    }
  }
  const stat: WeeklyShareStat = {
    weekStart,
    sessions: week.length,
    minutes: week.reduce((sum, log) => sum + log.minutes, 0),
    load: week.reduce((sum, log) => sum + calcLoad(log), 0),
    rpeAvg: avg(week.map((log) => log.rpe)),
    goalScoreAvg: avg(week.map((log) => log.goalScore)),
    reflectionRate: week.length ? Math.round((week.filter(hasReflection).length / week.length) * 100) : 0,
    actionDoneRate: actionDoneRate(week),
    focusAreas,
  }
  if (includeWellness) {
    stat.wellness = {
      fatigueAvg: avg(week.map((log) => log.condition?.fatigue)),
      sorenessAvg: avg(week.map((log) => log.condition?.soreness)),
      confidenceAvg: avg(week.map((log) => log.mind?.confidence)),
      focusAvg: avg(week.map((log) => log.mind?.focus)),
      stressAvg: avg(week.map((log) => log.mind?.stress)),
    }
  }
  return stat
}

/**
 * 선수 → 코치 공유 파일.
 * 포함: 익명 코드, 연령대, 포지션 큰 분류, 주간 숫자 요약.
 * 제외: 이름, 팀명, 날짜별 기록, 자유 서술(회고/메모), 상대팀, 영상 링크, 건강 상세.
 */
export function buildPlayerShareFile(logs: LogEntry[], profile: Pick<Profile, 'playerCode' | 'ageGroup' | 'positionGroup' | 'shareWellness'>, today = todayISO()): PlayerShareFile {
  if (!profile.playerCode) throw new Error('익명 코드가 없습니다. 설정에서 먼저 만들어 주세요.')
  const current = startOfWeekISO(today)
  const weeks: WeeklyShareStat[] = []
  for (let i = SHARE_WEEKS - 1; i >= 0; i -= 1) {
    weeks.push(weeklyShareStat(logs, addDaysISO(current, -7 * i), Boolean(profile.shareWellness)))
  }
  return {
    format: 'ftl-player-summary',
    version: 1,
    playerCode: profile.playerCode,
    ageGroup: profile.ageGroup,
    positionGroup: profile.positionGroup,
    generatedWeek: current,
    weeks,
  }
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}
function numOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}
function isoWeek(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('주 시작일 형식이 올바르지 않습니다.')
  return value
}

/** 받은 파일을 화이트리스트 필드만 남기고 다시 만든다 (이름 같은 다른 필드가 섞여 있어도 버림). */
export function parsePlayerShareFile(raw: string): PlayerShareFile {
  const data = JSON.parse(raw) as Record<string, unknown>
  if (data.format !== 'ftl-player-summary' || data.version !== 1) throw new Error('선수 요약 파일이 아닙니다.')
  const code = data.playerCode
  if (typeof code !== 'string' || !/^P-[A-Z0-9]{4}$/.test(code)) throw new Error('익명 코드 형식이 올바르지 않습니다.')
  if (!Array.isArray(data.weeks)) throw new Error('주간 데이터가 없습니다.')
  const weeks = (data.weeks as Array<Record<string, unknown>>).slice(-SHARE_WEEKS).map((week) => {
    const focusAreas: Record<string, number> = {}
    const rawFocus = (week.focusAreas ?? {}) as Record<string, unknown>
    for (const area of FOCUS_AREAS) {
      if (typeof rawFocus[area] === 'number') focusAreas[area] = num(rawFocus[area])
    }
    const stat: WeeklyShareStat = {
      weekStart: isoWeek(week.weekStart),
      sessions: num(week.sessions),
      minutes: num(week.minutes),
      load: num(week.load),
      rpeAvg: numOrNull(week.rpeAvg),
      goalScoreAvg: numOrNull(week.goalScoreAvg),
      reflectionRate: num(week.reflectionRate),
      actionDoneRate: numOrNull(week.actionDoneRate),
      focusAreas,
    }
    const wellness = week.wellness as Record<string, unknown> | undefined
    if (wellness && typeof wellness === 'object') {
      stat.wellness = {
        fatigueAvg: numOrNull(wellness.fatigueAvg),
        sorenessAvg: numOrNull(wellness.sorenessAvg),
        confidenceAvg: numOrNull(wellness.confidenceAvg),
        focusAvg: numOrNull(wellness.focusAvg),
        stressAvg: numOrNull(wellness.stressAvg),
      }
    }
    return stat
  })
  return {
    format: 'ftl-player-summary',
    version: 1,
    playerCode: code,
    ageGroup: AGE_GROUPS.includes(data.ageGroup as AgeGroup) ? (data.ageGroup as AgeGroup) : undefined,
    positionGroup: POSITION_GROUPS.includes(data.positionGroup as PositionGroup) ? (data.positionGroup as PositionGroup) : undefined,
    generatedWeek: isoWeek(data.generatedWeek),
    weeks,
  }
}

/** 최근 n주(이번 주 제외, 지난 완료 주 기준) 평균 */
export function recentAverage(weeks: WeeklyShareStat[], key: 'minutes' | 'load' | 'sessions', n = 4): number {
  const current = startOfWeekISO(todayISO())
  const done = weeks.filter((week) => week.weekStart < current).slice(-n)
  if (done.length === 0) return 0
  return Math.round(done.reduce((sum, week) => sum + week[key], 0) / done.length)
}

/** 4주 급성:만성 부하 비율 대신 쓰는 단순 지표: 지난주 부하 / 이전 4주 평균 */
export function loadSpike(weeks: WeeklyShareStat[]): number | null {
  const current = startOfWeekISO(todayISO())
  const done = weeks.filter((week) => week.weekStart < current)
  if (done.length < 2) return null
  const last = done[done.length - 1].load
  const base = done.slice(-5, -1)
  const baseAvg = base.reduce((sum, week) => sum + week.load, 0) / base.length
  if (baseAvg <= 0) return null
  return Math.round((last / baseAvg) * 100) / 100
}

/** 코치 → 선수 공유 파일: 선수별 데이터 없이 평균과 분포 숫자만 */
export function buildTeamShareFile(
  members: TeamMemberSummary[],
  plan: TeamPlan | undefined,
  today = todayISO(),
): TeamShareFile {
  if (members.length < MIN_TEAM_SIZE) {
    throw new Error(`선수 ${MIN_TEAM_SIZE}명 이상이 모여야 팀 평균을 공유할 수 있어요 (개인 추정 방지).`)
  }
  const perPlayer = members.map((member) => ({
    minutes: recentAverage(member.weeks, 'minutes'),
    load: recentAverage(member.weeks, 'load'),
    sessions: recentAverage(member.weeks, 'sessions'),
    goal: avg(member.weeks.map((week) => week.goalScoreAvg ?? undefined)),
    reflection: avg(member.weeks.filter((week) => week.sessions > 0).map((week) => week.reflectionRate)),
  }))
  const mean = (values: number[]) => Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
  const ageGroups = new Set(members.map((member) => member.ageGroup).filter(Boolean))
  return {
    format: 'ftl-team-summary',
    version: 1,
    generatedWeek: startOfWeekISO(today),
    playerCount: members.length,
    ageGroup: ageGroups.size === 1 ? [...ageGroups][0] : undefined,
    averages: {
      weeklyMinutes: mean(perPlayer.map((p) => p.minutes)),
      weeklyLoad: mean(perPlayer.map((p) => p.load)),
      weeklySessions: Math.round((perPlayer.reduce((sum, p) => sum + p.sessions, 0) / perPlayer.length) * 10) / 10,
      goalScoreAvg: avg(perPlayer.map((p) => p.goal ?? undefined)),
      reflectionRate: mean(perPlayer.map((p) => p.reflection ?? 0)),
    },
    // 정렬해서 누가 어느 값인지 순서로도 알 수 없게 한다. 100 단위로 반올림해 개인 값 특정을 어렵게 한다.
    loadDistribution: perPlayer.map((p) => Math.round(p.load / 100) * 100).sort((a, b) => a - b),
    plan: plan
      ? {
          weekStart: plan.weekStart,
          focus: plan.focus,
          targetLoadMin: plan.targetLoadMin,
          targetLoadMax: plan.targetLoadMax,
          blocks: plan.blocks,
          mentalTheme: plan.mentalTheme,
        }
      : undefined,
  }
}

export function parseTeamShareFile(raw: string): TeamShareFile {
  const data = JSON.parse(raw) as TeamShareFile
  if (data.format !== 'ftl-team-summary' || data.version !== 1) throw new Error('팀 요약 파일이 아닙니다.')
  if (typeof data.playerCount !== 'number' || data.playerCount < MIN_TEAM_SIZE) throw new Error('팀 인원이 너무 적어 사용할 수 없습니다.')
  if (!Array.isArray(data.loadDistribution) || !data.averages) throw new Error('팀 평균 데이터가 없습니다.')
  return data
}

/** 내 값이 팀 분포에서 몇 % 위치인지 (0=최저, 100=최고). 다른 선수 정보는 드러나지 않는다. */
export function percentileIn(distribution: number[], value: number): number {
  if (distribution.length === 0) return 0
  const below = distribution.filter((item) => item < value).length
  const equal = distribution.filter((item) => item === value).length
  return Math.round(((below + equal / 2) / distribution.length) * 100)
}
