import { z } from 'zod'

/** Optional number inputs: an empty field stays undefined instead of coercing to 0. */
function optionalNumber(min?: number, max?: number) {
  let base = z.number()
  if (min !== undefined) base = base.min(min)
  if (max !== undefined) base = base.max(max)
  return z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? undefined : Number(value)),
    base.optional(),
  )
}

/** 선택 안 함('')은 undefined 로 */
function optionalEnum<T extends [string, ...string[]]>(values: T) {
  return z.preprocess((value) => (value === '' || value === null ? undefined : value), z.enum(values).optional())
}

export const logSchema = z.object({
  kind: z.enum(['training', 'match']),
  date: z.string().min(1, '날짜를 선택하세요.'),
  title: z.string().optional(),
  type: z.enum(['team', 'individual', 'gym', 'recovery']),
  minutes: z.coerce.number().min(0, '0분 이상 입력하세요.').max(600, '600분 이하로 입력하세요.'),
  rpe: z.coerce.number().min(1, 'RPE는 1 이상이어야 합니다.').max(10, 'RPE는 10 이하이어야 합니다.'),
  opponent: z.string().optional(),
  result: z.enum(['win', 'draw', 'loss']).optional(),
  playedMinutes: optionalNumber(0, 200),
  position: z.string().optional(),
  goals: optionalNumber(0, 20),
  assists: optionalNumber(0, 20),
  content: z.string().optional(),
  strengths: z.string().optional(),
  improvements: z.string().optional(),
  nextAction: z.string().optional(),
  coachFeedback: z.string().optional(),
  tagsInput: z.string().optional(),
  condition: z
    .object({
      sleepHours: optionalNumber(0, 16),
      fatigue: optionalNumber(1, 5),
      soreness: optionalNumber(1, 5),
      pain: z.boolean().optional(),
    }),
  mind: z
    .object({
      confidence: optionalNumber(1, 5),
      focus: optionalNumber(1, 5),
      stress: optionalNumber(1, 5),
      arousal: optionalNumber(1, 5),
      emotionsInput: z.string().optional(),
      memo: z.string().optional(),
    }),
  videoUrl: z.string().optional(),
  selfAssessment: z.string().optional(),
  goal: z.string().optional(),
})

export type LogFormValues = z.infer<typeof logSchema>

export const tacticSchema = z.object({
  date: z.string().min(1, '날짜를 선택하세요.'),
  title: z.string().min(1, '제목을 입력하세요.'),
  category: z.string().min(1, '전술 분류를 선택하세요.'),
  formation: z.string().min(1, '포메이션을 입력하세요.'),
  opponentFormation: z.string().optional(),
  situation: z.string().optional(),
  principle: z.string().optional(),
  unitRole: z.string().optional(),
  myRole: z.string().optional(),
  goodScene: z.string().optional(),
  problemScene: z.string().optional(),
  nextAction: z.string().optional(),
  tagsInput: z.string().optional(),
})

export type TacticFormValues = z.infer<typeof tacticSchema>

export const profileSchema = z.object({
  name: z.string().min(1, '닉네임을 입력하세요.'),
  position: z.string().min(1, '포지션을 입력하세요.'),
  team: z.string().optional(),
  role: optionalEnum(['player', 'coach']),
  ageGroup: optionalEnum(['U12', 'U15', 'U18', 'adult']),
  positionGroup: optionalEnum(['GK', 'DF', 'MF', 'FW']),
  shareWellness: z.boolean().optional(),
  foot: z.string().optional(),
  weeklyTargetMinutes: z.coerce.number().min(0, '0분 이상 입력하세요.'),
  weeklyTargetCount: z.coerce.number().min(0, '0회 이상 입력하세요.'),
  arousalMin: optionalNumber(1, 5),
  arousalMax: optionalNumber(1, 5),
  benchWeeklyMinutes: optionalNumber(0),
  benchWeeklyLoad: optionalNumber(0),
})

export type ProfileFormValues = z.infer<typeof profileSchema>
