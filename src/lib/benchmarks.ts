import type { AgeGroup } from '../db/types'

/**
 * 공개 연구에서 가져온 주간 훈련 기준값.
 *
 * - 부하(load)는 이 앱과 같은 방식(세션 RPE(0~10) × 시간(분), 단위 AU)으로 측정된 값만 넣었다.
 * - 국가대표팀의 주간 부하는 공개된 자료가 없어서, 프로 1군 자료를 '프로' 기준으로 쓴다.
 * - estimate: true 는 논문 표·본문에서 직접 계산하거나 범위에서 읽은 추정치라는 뜻이다.
 */
export interface Benchmark {
  id: string
  label: string
  group: 'youth-elite' | 'pro'
  ageGroup?: AgeGroup
  weeklyMinutes: number
  weeklyLoad: number
  weeklySessions: number
  sessionRpe: number | null
  estimate: boolean
  note: string
  source: { title: string; url: string }
}

const CONNOLLY = {
  title: 'Connolly et al., How Do Young Soccer Players Train? 5-Year Analysis of Weekly Training Load in an Elite Youth Academy (이탈리아 엘리트 아카데미, 230명)',
  url: 'https://opus.lib.uts.edu.au/bitstream/10453/181623/3/How%20Do%20Young%20Soccer%20Players%20Train%20A%205-Year%20Analysis%20of%20Weekly%20Training%20Load%20and%20its%20Variability%20Between%20Age%20Groups%20in%20an%20Elite%20Youth%20Academy.pdf',
}

const LOS_ARCOS = {
  title: 'Los Arcos et al. (2015), J Sports Sci Med 14(2):394-401 (스페인 라리가 구단 2군, 14명)',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4424470',
}

const CLEMENTE = {
  title: 'Clemente et al. (2019), PLoS ONE 14(12):e0225522 (포르투갈 1부 프로팀, 27명)',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6892557',
}

export const BENCHMARKS: Benchmark[] = [
  {
    id: 'academy-u15',
    label: '유럽 엘리트 아카데미 U15 (주전)',
    group: 'youth-elite',
    ageGroup: 'U15',
    weeklyMinutes: 453,
    weeklyLoad: 1991,
    weeklySessions: 6,
    sessionRpe: 4.22,
    estimate: false,
    note: '시즌 중 보통 주: 그라운드 훈련 4회 + 웨이트 1회 + 경기 1회',
    source: CONNOLLY,
  },
  {
    id: 'academy-u17',
    label: '유럽 엘리트 아카데미 U17 (주전)',
    group: 'youth-elite',
    ageGroup: 'U18',
    weeklyMinutes: 498,
    weeklyLoad: 2581,
    weeklySessions: 6,
    sessionRpe: 4.96,
    estimate: false,
    note: '시즌 중 보통 주: 그라운드 훈련 4회 + 웨이트 1회 + 경기 1회',
    source: CONNOLLY,
  },
  {
    id: 'academy-u19',
    label: '유럽 엘리트 아카데미 U19 (주전)',
    group: 'youth-elite',
    ageGroup: 'U18',
    weeklyMinutes: 474,
    weeklyLoad: 2427,
    weeklySessions: 6,
    sessionRpe: 4.76,
    estimate: false,
    note: '시즌 중 보통 주',
    source: CONNOLLY,
  },
  {
    id: 'pro-reserve',
    label: '프로 2군 (스페인 라리가 구단)',
    group: 'pro',
    weeklyMinutes: 511,
    weeklyLoad: 1449,
    weeklySessions: 6,
    sessionRpe: 2.8,
    estimate: true,
    note: '시즌 중 주간 부하(호흡 RPE 기준). 주간 시간은 9주 총합에서 계산한 추정치',
    source: LOS_ARCOS,
  },
  {
    id: 'pro-first',
    label: '프로 1군 (포르투갈 1부)',
    group: 'pro',
    weeklyMinutes: 437,
    weeklyLoad: 1500,
    weeklySessions: 5.7,
    sessionRpe: null,
    estimate: true,
    note: '10주 표에서 계산한 주간 평균 시간·횟수, 시즌 중 부하는 본문 범위(약 1,500 AU)에서 읽은 추정치',
    source: CLEMENTE,
  },
]

export function defaultBenchmarkFor(ageGroup?: AgeGroup): Benchmark {
  if (ageGroup === 'U18') return BENCHMARKS[1]
  if (ageGroup === 'adult') return BENCHMARKS[4]
  return BENCHMARKS[0]
}

/** RPE(CR-10) 한국어 설명: 유소년이 숫자 대신 느낌으로 고를 수 있게 */
export const RPE_SCALE: Array<{ value: number; emoji: string; label: string }> = [
  { value: 1, emoji: '😌', label: '아주 가벼움' },
  { value: 2, emoji: '🙂', label: '가벼움' },
  { value: 3, emoji: '🙂', label: '보통' },
  { value: 4, emoji: '😮‍💨', label: '조금 힘듦' },
  { value: 5, emoji: '😤', label: '힘듦' },
  { value: 6, emoji: '😤', label: '힘듦+' },
  { value: 7, emoji: '🥵', label: '매우 힘듦' },
  { value: 8, emoji: '🥵', label: '매우 힘듦+' },
  { value: 9, emoji: '🔥', label: '거의 한계' },
  { value: 10, emoji: '💀', label: '최대' },
]
