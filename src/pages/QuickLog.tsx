import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { LogEntry, PdcaCheck, TrainingType } from '../db/types'
import { saveLog } from '../lib/repo'
import { todayISO } from '../lib/date'
import { RPE_SCALE } from '../lib/benchmarks'
import { badgesFor, FOCUS_AREAS, GOOD_CHIPS, levelFor, NEXT_CHIPS, totalXp, xpForLog } from '../lib/pdca'
import { cx } from '../lib/utils'
import { mentalCount } from '../lib/mental'
import { ExperimentCheck, GoalPlan, PrevActionCheck, usePdcaContext } from '../components/PdcaFields'
import { Button, Card, ChipPicker, Label, ProgressBar, ScorePicker } from '../components/ui'

type Kind = { kind: LogEntry['kind']; type: TrainingType; emoji: string; label: string }

const KINDS: Kind[] = [
  { kind: 'training', type: 'team', emoji: '👟', label: '팀 훈련' },
  { kind: 'training', type: 'individual', emoji: '🎯', label: '개인 훈련' },
  { kind: 'training', type: 'gym', emoji: '🏋️', label: '웨이트' },
  { kind: 'training', type: 'recovery', emoji: '🧘', label: '회복' },
  { kind: 'match', type: 'team', emoji: '🏟️', label: '경기' },
]
const MINUTES = [30, 45, 60, 75, 90, 120]
const STEPS = ['무엇을', '얼마나', '목표 체크', '한 줄 회고']

interface Celebration {
  xp: number
  levelTitle: string
  levelEmoji: string
  progress: number
  newBadges: string[]
}

/** 30초 기록: 유소년이 숫자 입력·긴 글 없이 탭 위주로 PDCA 를 한 바퀴 돌 수 있게 */
export function QuickLogPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [choice, setChoice] = useState<Kind>(KINDS[0])
  const [minutes, setMinutes] = useState(90)
  const [rpe, setRpe] = useState(5)
  const [goal, setGoal] = useState('')
  const [goalScore, setGoalScore] = useState<number | undefined>()
  const [prevCheck, setPrevCheck] = useState<PdcaCheck | undefined>()
  const [experimentDone, setExperimentDone] = useState<boolean | undefined>()
  const [tags, setTags] = useState<string[]>([])
  const [confidence, setConfidence] = useState<number | undefined>()
  const [focus, setFocus] = useState<number | undefined>()
  const [strengths, setStrengths] = useState('')
  const [nextAction, setNextAction] = useState('')
  const [celebration, setCelebration] = useState<Celebration | null>(null)
  const pdca = usePdcaContext(undefined, todayISO())
  const logs = useLiveQuery(() => db.logs.toArray(), [])
  const experiments = useLiveQuery(() => db.experiments.toArray(), [])

  const save = async () => {
    const entry: Omit<LogEntry, 'id' | 'createdAt' | 'updatedAt'> = {
      kind: choice.kind,
      date: todayISO(),
      type: choice.type,
      minutes,
      rpe,
      tags,
      condition: {},
      mind: { emotions: [], confidence, focus },
      goal: goal.trim() || undefined,
      goalScore,
      prevCheck,
      strengths: strengths.trim() || undefined,
      nextAction: nextAction.trim() || undefined,
      experimentId: pdca?.experiment?.id,
      experimentDone: pdca?.experiment ? Boolean(experimentDone) : undefined,
      quick: true,
    }
    const before = badgesFor(logs ?? [], experiments ?? []).filter((badge) => badge.earned).map((badge) => badge.id)
    await saveLog(entry)
    const allLogs = await db.logs.toArray()
    const after = badgesFor(allLogs, experiments ?? [])
    const level = levelFor(totalXp(allLogs, experiments ?? [], mentalCount(await db.mindHabits.toArray(), await db.mindsetRoutines.toArray())))
    setCelebration({
      xp: xpForLog({ ...entry, createdAt: 0, updatedAt: 0 }),
      levelTitle: level.title,
      levelEmoji: level.emoji,
      progress: level.progress,
      newBadges: after.filter((badge) => badge.earned && !before.includes(badge.id)).map((badge) => `${badge.emoji} ${badge.title}`),
    })
  }

  if (celebration) {
    return (
      <div className="mx-auto max-w-md py-8 text-center">
        <div className="animate-bounce text-6xl" aria-hidden="true">⚽</div>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">오늘도 한 장 쌓았어요!</h1>
        <p className="mt-2 text-lg font-semibold text-emerald-600">+{celebration.xp} XP</p>
        <Card className="mt-6 p-4 text-left">
          <p className="text-sm font-semibold text-slate-700">
            {celebration.levelEmoji} {celebration.levelTitle}
          </p>
          <div className="mt-2">
            <ProgressBar value={celebration.progress} />
          </div>
          {celebration.newBadges.length > 0 ? (
            <div className="mt-4">
              <p className="text-sm font-semibold text-slate-700">새 배지 획득!</p>
              <p className="mt-1 text-lg">{celebration.newBadges.join('  ')}</p>
            </div>
          ) : null}
          {nextAction ? (
            <p className="mt-4 rounded-lg bg-sky-50 p-3 text-sm text-sky-800">
              다음 기록 때 <b>“{nextAction}”</b> 을(를) 실천했는지 물어볼게요.
            </p>
          ) : null}
        </Card>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => void navigate('/')}>홈으로</Button>
          <Link to="/growth">
            <Button variant="secondary">성장·분석 보기</Button>
          </Link>
        </div>
      </div>
    )
  }

  const rpeInfo = RPE_SCALE.find((item) => item.value === rpe)

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">⚡ 30초 기록</h1>
      </div>
      <ol className="mb-4 flex gap-1" aria-label="진행 단계">
        {STEPS.map((label, index) => (
          <li key={label} className="flex-1">
            <div className={cx('h-1.5 rounded-full', index <= step ? 'bg-emerald-500' : 'bg-slate-200')} />
            <p className={cx('mt-1 text-center text-[11px]', index === step ? 'font-semibold text-slate-900' : 'text-slate-400')}>{label}</p>
          </li>
        ))}
      </ol>

      <Card className="p-4">
        {step === 0 ? (
          <div>
            <p className="text-base font-semibold text-slate-900">오늘 무엇을 했나요?</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {KINDS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={choice.label === item.label}
                  onClick={() => {
                    setChoice(item)
                    setStep(1)
                  }}
                  className={cx(
                    'flex flex-col items-center rounded-2xl border p-4 text-sm font-semibold',
                    choice.label === item.label ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-white',
                  )}
                >
                  <span className="text-3xl" aria-hidden="true">{item.emoji}</span>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-5">
            <div>
              <p className="text-base font-semibold text-slate-900">몇 분 했나요?</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {MINUTES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={minutes === value}
                    onClick={() => setMinutes(value)}
                    className={cx('rounded-xl border py-2 text-sm font-semibold', minutes === value ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200')}
                  >
                    {value}분
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900">얼마나 힘들었나요?</p>
              <div className="mt-3 text-center">
                <span className="text-5xl" aria-hidden="true">{rpeInfo?.emoji}</span>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {rpe} · {rpeInfo?.label}
                </p>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={rpe}
                aria-label="운동 강도 RPE"
                onChange={(event) => setRpe(Number(event.target.value))}
                className="mt-2 w-full accent-emerald-600"
              />
              <p className="mt-1 text-center text-xs text-slate-500">오늘 부하 {minutes * rpe} (시간 × 강도)</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">어떤 걸 연습했나요? (선택)</p>
              <ChipPicker
                options={FOCUS_AREAS}
                selected={tags}
                multi
                onPick={(tag) => setTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]))}
              />
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-violet-200 bg-violet-50 p-3">
              <p className="text-xs font-semibold text-violet-700">🧠 멘탈 체크</p>
              <Label>오늘 자신감</Label>
              <ScorePicker name="자신감" value={confidence} onChange={setConfidence} />
              <Label className="mt-3">오늘 집중도</Label>
              <ScorePicker name="집중도" value={focus} onChange={setFocus} />
            </div>
            <PrevActionCheck pending={pdca?.pending ?? null} value={prevCheck} onChange={setPrevCheck} />
            <GoalPlan context={pdca} goal={goal} onGoal={setGoal} />
            <div>
              <Label>⭐ 목표를 얼마나 이뤘나요?</Label>
              <ScorePicker name="목표 달성도" value={goalScore} labels={['1', '2', '3', '4', '5']} onChange={setGoalScore} />
            </div>
            <ExperimentCheck experiment={pdca?.experiment} done={experimentDone} onChange={setExperimentDone} />
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <div>
              <Label htmlFor="q-good">👍 오늘 잘한 것 하나</Label>
              <input
                id="q-good"
                value={strengths}
                onChange={(event) => setStrengths(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <ChipPicker options={GOOD_CHIPS} onPick={setStrengths} />
            </div>
            <div>
              <Label htmlFor="q-next">➡️ 다음 훈련에서 할 행동 하나</Label>
              <input
                id="q-next"
                value={nextAction}
                onChange={(event) => setNextAction(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <ChipPicker options={NEXT_CHIPS} onPick={setNextAction} />
            </div>
          </div>
        ) : null}
      </Card>

      <div className="mt-4 flex justify-between gap-3">
        <Button variant="secondary" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>
          이전
        </Button>
        {step < STEPS.length - 1 ? (
          step > 0 ? <Button onClick={() => setStep((value) => value + 1)}>다음</Button> : null
        ) : (
          <Button onClick={() => void save()}>저장하고 XP 받기</Button>
        )}
      </div>
    </div>
  )
}
