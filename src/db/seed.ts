import { db } from './db'
import type { CopingPlan, MindGoal, MindsetRoutine } from './types'

const defaultRoutines: MindsetRoutine[] = [
  {
    kind: 'routine',
    title: '경기 전 루틴',
    cue: '지금 할 수 있는 것에 집중',
    steps: [
      '경기 60분 전: 호흡 4-6 리듬 5회',
      '경기 30분 전: 오늘 할 3가지 플레이 시각화',
      '경기 직전: 큐워드 한 번 말하기',
    ],
    checklist: ['호흡 5회', '3가지 플레이 상상', '큐워드 확인'],
    visualization: '오른발 컷인 후 왼발 마무리 장면',
    breathing: '4초 들이쉬기 / 6초 내쉬기',
    active: true,
    order: 1,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    kind: 'reset',
    title: '실수 후 리셋 카드',
    cue: '멈춤 → 호흡 → 큐워드 → 다음 플레이',
    steps: [
      '멈춤: 판단을 2초 멈춘다.',
      '호흡: 짧게 2회 들이쉬고 내쉰다.',
      '큐워드: 내 큐워드를 말한다.',
      '다음 플레이: 다음 행동 한 가지에 집중한다.',
    ],
    checklist: ['멈춤', '호흡', '큐워드', '다음 행동'],
    visualization: '실수 직후 다음 패스를 정확히 성공시키는 장면',
    active: true,
    order: 2,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
]

const defaultCopingPlans: CopingPlan[] = [
  {
    situation: '실점 직후',
    action: '10초 호흡 후 다음 플레이에만 집중한다.',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    situation: '주심 판정에 흔들릴 때',
    action: '판정은 바꿀 수 없다. 다음 행동 한 가지를 말로 되뇐다.',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
]

const defaultMindGoals: MindGoal[] = [
  {
    title: '경기 전 루틴 매 경기 실행',
    weeklyTargetCount: 1,
    practiceLog: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  {
    title: '시각화 훈련 주 3회',
    weeklyTargetCount: 3,
    practiceLog: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
]

export async function ensureSeedData(): Promise<void> {
  const routineCount = await db.mindsetRoutines.count()
  if (routineCount === 0) {
    await db.mindsetRoutines.bulkAdd(defaultRoutines)
  }

  const copingCount = await db.copingPlans.count()
  if (copingCount === 0) {
    await db.copingPlans.bulkAdd(defaultCopingPlans)
  }

  const goalCount = await db.mindGoals.count()
  if (goalCount === 0) {
    await db.mindGoals.bulkAdd(defaultMindGoals)
  }
}
