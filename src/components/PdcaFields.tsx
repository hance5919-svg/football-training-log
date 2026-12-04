import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { ActionCheck, Experiment, PdcaCheck } from '../db/types'
import { activeExperiment, findPendingAction, type PendingAction } from '../lib/pdca'
import { formatShortDate } from '../lib/date'
import { ChipPicker, Label, ScorePicker } from './ui'
import { cx } from '../lib/utils'

export interface PdcaContext {
  pending: PendingAction | null
  experiment?: Experiment
  teamFocus: string[]
}

/** 기록 화면에서 Plan/Check 에 필요한 정보: 지난 다음 행동, 진행 중 실험, 팀 포커스 */
export function usePdcaContext(excludeId?: number, date?: string): PdcaContext | undefined {
  return useLiveQuery(async () => {
    const [logs, experiments, team] = await Promise.all([
      db.logs.toArray(),
      db.experiments.toArray(),
      db.teamSnapshot.get('team'),
    ])
    return {
      pending: findPendingAction(logs, excludeId),
      experiment: activeExperiment(experiments, date),
      teamFocus: team?.data.plan?.focus ?? [],
    }
  }, [excludeId, date])
}

const CHECK_OPTIONS: Array<{ value: ActionCheck; label: string; emoji: string }> = [
  { value: 'done', label: '했다', emoji: '✅' },
  { value: 'partly', label: '조금', emoji: '🤏' },
  { value: 'not', label: '못했다', emoji: '❌' },
]

export function PrevActionCheck({
  pending,
  existing,
  value,
  onChange,
}: {
  pending: PendingAction | null
  existing?: PdcaCheck
  value?: PdcaCheck
  onChange: (value: PdcaCheck | undefined) => void
}) {
  const target = existing ?? (pending ? { action: pending.action, fromLogId: pending.logId } : null)
  if (!target) return null
  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50 p-3">
      <p className="text-xs font-semibold text-sky-700">
        ✔️ CHECK · 지난번에 정한 다음 행동{pending && !existing ? ` (${formatShortDate(pending.date)})` : ''}
      </p>
      <p className="mt-1 text-sm font-medium text-slate-900">“{target.action}”</p>
      <div className="mt-2 flex gap-2">
        {CHECK_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value?.result === option.value}
            onClick={() =>
              onChange(
                value?.result === option.value
                  ? undefined
                  : { action: target.action, fromLogId: target.fromLogId, result: option.value, effect: value?.effect },
              )
            }
            className={cx(
              'flex-1 rounded-xl border px-2 py-2 text-sm font-semibold',
              value?.result === option.value ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 bg-white text-slate-700',
            )}
          >
            {option.emoji} {option.label}
          </button>
        ))}
      </div>
      {value && value.result !== 'not' ? (
        <div className="mt-3">
          <Label>효과가 있었나요?</Label>
          <ScorePicker
            name="실천 효과"
            value={value.effect}
            labels={['👎', '🤷', '🙂', '👍', '🚀']}
            onChange={(effect) => onChange({ ...value, effect })}
          />
        </div>
      ) : null}
    </div>
  )
}

export function GoalPlan({
  context,
  goal,
  onGoal,
}: {
  context: PdcaContext | undefined
  goal: string
  onGoal: (goal: string) => void
}) {
  const suggestions = [
    ...(context?.pending ? [context.pending.action] : []),
    ...(context?.experiment ? [context.experiment.action] : []),
    ...(context?.teamFocus ?? []).map((focus) => `팀 포커스: ${focus}`),
  ]
  return (
    <div>
      <Label htmlFor="goal">🎯 PLAN · 오늘 노린 목표 한 가지</Label>
      <input
        id="goal"
        value={goal}
        onChange={(event) => onGoal(event.target.value)}
        placeholder="예) 공 받기 전에 어깨 너머 두 번 보기"
        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
      />
      {suggestions.length > 0 ? <ChipPicker options={[...new Set(suggestions)]} onPick={onGoal} /> : null}
    </div>
  )
}

export function ExperimentCheck({
  experiment,
  done,
  onChange,
}: {
  experiment?: Experiment
  done?: boolean
  onChange: (done: boolean) => void
}) {
  if (!experiment) return null
  return (
    <label className="flex items-start gap-3 rounded-xl border border-violet-200 bg-violet-50 p-3">
      <input
        type="checkbox"
        checked={Boolean(done)}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-5 w-5 rounded border-slate-300"
      />
      <span>
        <span className="block text-xs font-semibold text-violet-700">🧪 진행 중인 개선 실험: {experiment.title}</span>
        <span className="block text-sm text-slate-900">오늘 “{experiment.action}” 을(를) 실천했어요</span>
      </span>
    </label>
  )
}
