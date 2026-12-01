import { db } from '../db/db'
import type { LogEntry } from '../db/types'
import { addDaysISO, todayISO } from './date'
import { emptyBoard } from './board'

function logFromPartial(
  partial: Omit<LogEntry, 'createdAt' | 'updatedAt'>,
): LogEntry {
  const now = Date.now()
  return { ...partial, createdAt: now, updatedAt: now }
}

export async function createSampleData(): Promise<void> {
  const today = todayISO()
  const logs: LogEntry[] = [
    logFromPartial({
      kind: 'training',
      date: addDaysISO(today, -1),
      type: 'team',
      title: '팀 전술 훈련',
      minutes: 90,
      rpe: 7,
      content: '4-3-3 빌드업과 하프스페이스 침투 반복',
      segments: [
        { id: 'sample-seg-1', phase: 'warmup', minutes: 15, intensity: 2, memo: '동적 스트레칭, 리듬 드리블' },
        { id: 'sample-seg-2', phase: 'technical', minutes: 20, intensity: 4, memo: '하프스페이스 침투 패스 반복' },
        { id: 'sample-seg-3', phase: 'tactical', minutes: 30, intensity: 5, memo: '빌드업 상황별 대응' },
        { id: 'sample-seg-4', phase: 'scrimmage', minutes: 20, intensity: 5, memo: '11대11 스림' },
        { id: 'sample-seg-5', phase: 'cooldown', minutes: 5, intensity: 1, memo: '정적 스트레칭' },
      ],
      strengths: '첫 터치 후 진행 방향이 빨라졌다.',
      improvements: '역압박 상황에서 몸 방향이 늦었다.',
      nextAction: '다음 훈련에서 역압박 시 헛스텝 유도 연습',
      coachFeedback: '패스 전에 고개를 더 자주 들자.',
      tags: ['빌드업', '하프스페이스'],
      condition: { sleepHours: 7.5, fatigue: 3, soreness: 2, pain: false },
      mind: { confidence: 4, focus: 4, stress: 2, emotions: ['의욕적'], memo: '새 전술이 점점 익숙해진다.' },
    }),
    logFromPartial({
      kind: 'training',
      date: addDaysISO(today, -2),
      type: 'gym',
      title: '하체 웨이트',
      minutes: 60,
      rpe: 5,
      content: '스쿼트, 런지, 코어 안정화',
      strengths: '무릎 정렬이 안정적이었다.',
      improvements: '마지막 세트에서 자세가 무너졌다.',
      nextAction: '다음 웨이트에서 마지막 세트 무게 5% 줄이기',
      tags: ['웨이트', '코어'],
      condition: { sleepHours: 7, fatigue: 3, soreness: 4, pain: false },
      mind: { confidence: 3, focus: 4, stress: 3, emotions: ['답답함'], memo: '체중 감량이 더 필요하다.' },
    }),
    logFromPartial({
      kind: 'match',
      date: addDaysISO(today, -4),
      type: 'team',
      title: '리그 경기',
      minutes: 90,
      rpe: 8,
      opponent: 'AFC 청백',
      result: 'win',
      playedMinutes: 72,
      position: 'LWB',
      goals: 1,
      assists: 0,
      content: '사이드 오버로드로 동점골 어시스트 후 역전골 득점',
      scenes: [
        { id: 'sample-scene-1', half: 'first', minute: 18, category: 'attack', actions: ['슈팅'], result: 'success', memo: '컷인 후 왼발 슈팅' },
        { id: 'sample-scene-2', half: 'first', minute: 34, category: 'defense', actions: ['태클'], result: 'fail', memo: '아웃스윙 마크 늦음' },
        { id: 'sample-scene-3', half: 'second', minute: 63, category: 'transition', actions: ['인터셉트', '패스'], result: 'success', memo: '역압박 후 빠른 전환' },
        { id: 'sample-scene-4', half: 'second', minute: 71, category: 'attack', actions: ['드리블', '슈팅'], result: 'success', memo: '오버로드 후 역전골' },
      ],
      strengths: '1:1 상황에서 자신 있게 돌파했다.',
      improvements: '아웃스윙 상황에서 마크가 늦었다.',
      nextAction: '수비 전환 시 라인 정리 우선 판단',
      tags: ['리그', '사이드'],
      condition: { sleepHours: 6.5, fatigue: 4, soreness: 3, pain: true, painArea: '오른쪽 햄스트링' },
      mind: { confidence: 5, focus: 4, stress: 3, emotions: ['의욕적', '예민함'], memo: '후반에 집중이 흔들렸다.' },
      selfAssessment: '7/10',
      videoUrl: 'https://example.com/highlight',
    }),
    logFromPartial({
      kind: 'training',
      date: addDaysISO(today, -5),
      type: 'recovery',
      title: '회복 세션',
      minutes: 40,
      rpe: 2,
      content: '가벼운 조깅, 스트레칭, 아이싱',
      strengths: '순환을 위한 유산소를 챙겼다.',
      improvements: '수면 시간이 부족했다.',
      nextAction: '취침 1시간 전 화면 끄기',
      tags: ['회복'],
      condition: { sleepHours: 5.5, fatigue: 4, soreness: 3, pain: false },
      mind: { confidence: 3, focus: 3, stress: 4, emotions: ['불안'], memo: '경기 전 긴장이 컸다.' },
    }),
    logFromPartial({
      kind: 'training',
      date: addDaysISO(today, -8),
      type: 'individual',
      title: '개인 피니싱',
      minutes: 70,
      rpe: 6,
      content: '박스 안 침투 후 마무리, 패스 받기 후 슈팅',
      strengths: '왼발 마무리 성공률이 올랐다.',
      improvements: '첫 터치 후 슈팅 각도가 좁았다.',
      nextAction: '왼발 첫 터치 방향 세 가지 반복',
      tags: ['피니싱', '왼발'],
      condition: { sleepHours: 8, fatigue: 2, soreness: 2, pain: false },
      mind: { confidence: 4, focus: 5, stress: 2, emotions: ['의욕적'], memo: '개인 훈련이 즐거웠다.' },
    }),
  ]

  await db.logs.bulkAdd(logs)

  const board = emptyBoard()
  await db.tacticNotes.bulkAdd([
    {
      date: addDaysISO(today, -4),
      title: '역압박 트리거',
      category: '공수 전환',
      formation: '4-3-3',
      opponentFormation: '4-2-3-1',
      situation: '상대 풀백이 안쪽으로 컷인할 때',
      principle: '가장 가까운 선수가 즉시 압박, 나머지는 패스 라인 차단',
      unitRole: '프론트 3명은 상대 빌드업 각도를 좁히고, 미드필드 2명은 하프스페이스를 닫는다.',
      myRole: 'LWB는 상대 우측 윙어를 바깥으로 몰아넣는다.',
      goodScene: '전반 18분 상대 풀백 컷인을 유도해 턴오버로 전환',
      problemScene: '후반 63분 압박 시작이 늦어 중앙 패스 허용',
      nextAction: '트리거 시 즉시 전진 스텝 반복 연습',
      tags: ['역압박', '트리거'],
      boardVector: board,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
    {
      date: addDaysISO(today, -8),
      title: '왼발 침투 후 마무리',
      category: '마무리',
      formation: '4-3-3',
      opponentFormation: '5-3-2',
      situation: '박스 좌측에서 1:1 우위',
      principle: '첫 터치로 각도를 열고 2번째 터치에 슈팅',
      unitRole: '측면 선수는 박스 라인을 침투, 중앙 선수는 리바운드 대비',
      myRole: 'LWB는 오버랩 후 하이라인 컷백 또는 직접 슈팅',
      goodScene: '왼발 마무리 3회 중 2회 성공',
      problemScene: '강한 압박에서 각도 협소',
      nextAction: '압박 상황에서 첫 터치 방향 다양화',
      tags: ['피니싱', '왼발'],
      boardVector: board,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  ])
}
