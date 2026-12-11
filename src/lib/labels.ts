import type { LogEntry } from '../db/types'

export const KIND_LABEL: Record<LogEntry['kind'], string> = {
  training: '훈련',
  match: '경기',
}

export const TYPE_LABEL: Record<LogEntry['type'], string> = {
  team: '팀 훈련',
  individual: '개인 훈련',
  tactical: '전술 훈련',
  gym: '웨이트',
  recovery: '회복',
}
