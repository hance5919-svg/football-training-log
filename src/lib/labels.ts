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

export const MATCH_TYPE_LABEL: Record<LogEntry['type'], string> = {
  team: '공식 경기 / 리그',
  individual: '연습 경기 / 친선전',
  tactical: '전술 평가전',
  gym: '자체 청백전',
  recovery: '토너먼트 / 컵 대회',
}
