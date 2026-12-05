import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { todayISO, timestampToISO } from '../lib/date'
import { toggleMindHabit } from '../lib/repo'
import { findPendingAction } from '../lib/pdca'
import { cx } from '../lib/utils'
import { Button, Card } from '../components/ui'

/**
 * 훈련·경기 전 3분 멘탈 준비 (Before The Field 'Prep Now', OneAthlete 경기 전 세션, Mindset FC 박스 호흡을 참고).
 * 1) 박스 호흡 4회 → 2) 오늘 집중할 것 1가지 시각화 → 3) 큐워드 외치기. 끝나면 루틴 실천·호흡/시각화 습관이 자동 체크된다.
 */
const PHASES = ['들이쉬기', '멈추기', '내쉬기', '멈추기'] as const
const SECONDS = 4
const ROUNDS = 4

function BreathCoach({ onDone }: { onDone: () => void }) {
  const [tick, setTick] = useState(0)
  const total = PHASES.length * SECONDS * ROUNDS
  useEffect(() => {
    if (tick >= total) {
      onDone()
      return
    }
    const timer = window.setTimeout(() => setTick((value) => value + 1), 1000)
    return () => window.clearTimeout(timer)
  }, [tick, total, onDone])
  const phaseIndex = Math.floor(tick / SECONDS) % PHASES.length
  const round = Math.min(ROUNDS, Math.floor(tick / (SECONDS * PHASES.length)) + 1)
  const big = phaseIndex === 0 || phaseIndex === 1
  return (
    <div className="flex flex-col items-center py-6">
      <div
        className={cx(
          'flex h-48 w-48 items-center justify-center rounded-full bg-violet-500/15 transition-transform ease-in-out motion-reduce:transition-none',
          big ? 'scale-110' : 'scale-75',
        )}
        style={{ transitionDuration: `${SECONDS}s` }}
      >
        <div className="text-center">
          <p className="text-2xl font-bold text-violet-700">{PHASES[phaseIndex]}</p>
          <p className="text-4xl font-bold tabular-nums text-slate-900">{SECONDS - (tick % SECONDS)}</p>
        </div>
      </div>
      <p className="mt-4 text-sm text-slate-600">
        박스 호흡 {round}/{ROUNDS}회
      </p>
      <button type="button" onClick={onDone} className="mt-2 text-xs text-slate-400 underline">
        건너뛰기
      </button>
    </div>
  )
}

export function PrepPage() {
  const routine = useLiveQuery(() => db.mindsetRoutines.filter((item) => item.kind === 'routine' && item.active !== false).first(), [])
  const logs = useLiveQuery(() => db.logs.toArray(), []) ?? []
  const pending = findPendingAction(logs)
  const [step, setStep] = useState<'intro' | 'breath' | 'focus' | 'cue' | 'done'>('intro')

  const finish = async () => {
    const today = todayISO()
    const habits = await db.mindHabits.where('date').equals(today).toArray()
    for (const label of ['호흡 훈련', '시각화 훈련']) {
      if (!habits.some((item) => item.label === label)) await toggleMindHabit(today, label)
    }
    if (routine?.id && !(routine.practiceLog ?? []).some((ts) => timestampToISO(ts) === today)) {
      await db.mindsetRoutines.update(routine.id, { practiceLog: [...(routine.practiceLog ?? []), Date.now()] })
    }
    setStep('done')
  }

  const focusText = pending?.action ?? routine?.visualization ?? '오늘 가장 잘하고 싶은 플레이 한 장면'

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-xl font-bold text-slate-900">🧠 3분 멘탈 준비</h1>
      <p className="mt-1 text-sm text-slate-600">훈련·경기 전에 몸처럼 마음도 워밍업해요.</p>

      <Card className="mt-4 p-5">
        {step === 'intro' ? (
          <div className="space-y-3 text-sm text-slate-700">
            <p>1. 박스 호흡 4회 (약 1분)</p>
            <p>2. 오늘 집중할 장면 떠올리기</p>
            <p>3. 나만의 큐워드 외치기</p>
            <Button className="mt-2 w-full" onClick={() => setStep('breath')}>
              시작하기
            </Button>
          </div>
        ) : null}

        {step === 'breath' ? <BreathCoach onDone={() => setStep('focus')} /> : null}

        {step === 'focus' ? (
          <div className="text-center">
            <p className="text-xs font-semibold text-violet-700">눈을 감고 10초 동안 떠올려요</p>
            <p className="mt-3 text-lg font-bold text-slate-900">“{focusText}”</p>
            <p className="mt-2 text-sm text-slate-600">그 장면을 성공하는 내 모습을 1인칭으로, 소리와 느낌까지 상상해요.</p>
            <Button className="mt-5 w-full" onClick={() => setStep('cue')}>
              떠올렸어요
            </Button>
          </div>
        ) : null}

        {step === 'cue' ? (
          <div className="text-center">
            <p className="text-xs font-semibold text-violet-700">작게 소리 내어 말해요</p>
            <p className="mt-3 text-2xl font-bold text-slate-900">“{routine?.cue ?? '지금 이 플레이에 집중'}”</p>
            <Button className="mt-5 w-full" onClick={() => void finish()}>
              준비 완료!
            </Button>
          </div>
        ) : null}

        {step === 'done' ? (
          <div className="text-center">
            <p className="text-5xl" aria-hidden="true">💪</p>
            <p className="mt-3 text-lg font-bold text-slate-900">마음 워밍업 끝! 오늘도 90분+</p>
            <p className="mt-1 text-sm text-violet-700">호흡·시각화 훈련 체크 +XP</p>
            <div className="mt-5 flex justify-center gap-2">
              <Link to="/">
                <Button variant="secondary">홈으로</Button>
              </Link>
              <Link to="/mindset">
                <Button>멘탈 코칭 보기</Button>
              </Link>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  )
}
