import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { CopingPlan, MindGoal, MindsetRoutine, RoutineKind } from '../db/types'
import { MindsetBriefing } from '../components/MindsetBriefing'
import { RoutineForm } from '../components/RoutineForm'
import { Badge, Button, Card, CardHeader, EmptyState, Input, Label, PageHeader, Textarea } from '../components/ui'
import { addDaysISO, formatKoreanDate, startOfWeekISO, timestampToISO, todayISO } from '../lib/date'
import { saveCopingPlan, saveMindGoal, saveRoutine, toggleMindHabit } from '../lib/repo'
import { cx } from '../lib/utils'

import { HABIT_LABELS } from '../lib/mental'

function CopingPlanForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: CopingPlan
  onSave: (plan: Omit<CopingPlan, 'id' | 'createdAt' | 'updatedAt'>) => void | Promise<void>
  onCancel: () => void
}) {
  const [situation, setSituation] = useState(initial?.situation ?? '')
  const [action, setAction] = useState(initial?.action ?? '')

  return (
    <Card className="mb-6">
      <CardHeader title="압박 대처 플랜 (If–Then)" />
      <div className="space-y-4 p-4">
        <div>
          <Label htmlFor="coping-situation">상황</Label>
          <Input
            id="coping-situation"
            placeholder="예) 실점 직후 / 주심 판정에 흔들릴 때 / 벤치 시작"
            value={situation}
            onChange={(event) => setSituation(event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="coping-action">그때 할 행동 (Then)</Label>
          <Textarea
            id="coping-action"
            rows={3}
            placeholder="예) 10초 호흡 후 다음 플레이에만 집중한다"
            value={action}
            onChange={(event) => setAction(event.target.value)}
          />
        </div>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onCancel}>
            취소
          </Button>
          <Button type="button" disabled={!situation.trim() || !action.trim()} onClick={() => void onSave({ situation: situation.trim(), action: action.trim() })}>
            저장
          </Button>
        </div>
      </div>
    </Card>
  )
}

function MindGoalForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: MindGoal
  onSave: (goal: Omit<MindGoal, 'id' | 'createdAt' | 'updatedAt'>) => void | Promise<void>
  onCancel: () => void
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [target, setTarget] = useState(initial?.weeklyTargetCount?.toString() ?? '')

  return (
    <Card className="mb-6">
      <CardHeader title="마인드 목표" />
      <div className="space-y-4 p-4">
        <div>
          <Label htmlFor="goal-title">목표</Label>
          <Input
            id="goal-title"
            placeholder="예) 실점 후 10초 안에 리셋 / 경기당 역압박 참여 3회"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="goal-target">주간 실천 목표 횟수 (선택)</Label>
          <Input
            id="goal-target"
            type="number"
            min={1}
            placeholder="예) 3"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
          />
        </div>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onCancel}>
            취소
          </Button>
          <Button type="button" disabled={!title.trim()} onClick={() => void onSave({ title: title.trim(), weeklyTargetCount: target ? Number(target) : undefined, practiceLog: initial?.practiceLog })}>
            저장
          </Button>
        </div>
      </div>
    </Card>
  )
}

export function MindsetPage() {
  const routines = useLiveQuery(() => db.mindsetRoutines.toArray(), [])
  const copingPlans = useLiveQuery(() => db.copingPlans.toArray(), [])
  const mindGoals = useLiveQuery(() => db.mindGoals.toArray(), [])
  const habits = useLiveQuery(() => db.mindHabits.toArray(), [])
  const logs = useLiveQuery(() => db.logs.toArray(), [])
  const profile = useLiveQuery(() => db.profile.get('me'), [])
  const [editingRoutine, setEditingRoutine] = useState<{ kind: RoutineKind; routine?: MindsetRoutine } | null>(null)
  const [editingCoping, setEditingCoping] = useState<{ plan?: CopingPlan } | null>(null)
  const [editingGoal, setEditingGoal] = useState<{ goal?: MindGoal } | null>(null)

  const routineList = (routines ?? []).filter((item) => item.kind === 'routine')
  const resetList = (routines ?? []).filter((item) => item.kind === 'reset')
  const recentChecks = (logs ?? [])
    .filter((log) => log.mind)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 10)
  const weekStart = startOfWeekISO()

  const practicedToday = (routine: MindsetRoutine): boolean =>
    (routine.practiceLog ?? []).some((ts) => timestampToISO(ts) === todayISO())

  const practiceCountThisWeek = (routine: MindsetRoutine): number =>
    (routine.practiceLog ?? []).filter((ts) => startOfWeekISO(timestampToISO(ts)) === weekStart).length

  const goalPracticedToday = (goal: MindGoal): boolean =>
    (goal.practiceLog ?? []).some((ts) => timestampToISO(ts) === todayISO())

  const goalCountThisWeek = (goal: MindGoal): number =>
    (goal.practiceLog ?? []).filter((ts) => startOfWeekISO(timestampToISO(ts)) === weekStart).length

  const habitStreak = (() => {
    const dates = [...new Set((habits ?? []).map((item) => item.date))]
    let cursor = todayISO()
    if (!dates.includes(cursor)) cursor = addDaysISO(cursor, -1)
    let streak = 0
    while (dates.includes(cursor)) {
      streak += 1
      cursor = addDaysISO(cursor, -1)
    }
    return streak
  })()

  const arousalZone = (() => {
    const min = profile?.arousalMin
    const max = profile?.arousalMax
    if (typeof min !== 'number' || typeof max !== 'number') return null
    const matches = (logs ?? [])
      .filter((log) => log.kind === 'match' && typeof log.mind.arousal === 'number')
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 5)
    if (matches.length === 0) return null
    const inZone = matches.filter((log) => {
      const value = log.mind.arousal ?? 0
      return value >= min && value <= max
    }).length
    return { inZone, total: matches.length }
  })()

  const todayHabits = new Set(
    (habits ?? []).filter((item) => item.date === todayISO()).map((item) => item.label),
  )

  const toggleHabit = async (label: string) => {
    await toggleMindHabit(todayISO(), label)
  }

  const saveRoutineHandler = async (routine: Omit<MindsetRoutine, 'id' | 'createdAt' | 'updatedAt'>) => {
    await saveRoutine({ ...routine, practiceLog: editingRoutine?.routine?.practiceLog }, editingRoutine?.routine)
    setEditingRoutine(null)
  }

  const removeRoutine = async (routine: MindsetRoutine) => {
    if (!routine.id || !window.confirm('정말 삭제하시겠습니까?')) return
    await db.mindsetRoutines.delete(routine.id)
    setEditingRoutine(null)
  }

  const markPracticed = async (routine: MindsetRoutine) => {
    if (!routine.id || practicedToday(routine)) return
    await db.mindsetRoutines.update(routine.id, {
      practiceLog: [...(routine.practiceLog ?? []), Date.now()],
    })
  }

  const saveCoping = async (plan: Omit<CopingPlan, 'id' | 'createdAt' | 'updatedAt'>) => {
    await saveCopingPlan(plan, editingCoping?.plan)
    setEditingCoping(null)
  }

  const removeCoping = async (plan: CopingPlan) => {
    if (!plan.id || !window.confirm('정말 삭제하시겠습니까?')) return
    await db.copingPlans.delete(plan.id)
    setEditingCoping(null)
  }

  const saveGoal = async (goal: Omit<MindGoal, 'id' | 'createdAt' | 'updatedAt'>) => {
    await saveMindGoal(goal, editingGoal?.goal)
    setEditingGoal(null)
  }

  const removeGoal = async (goal: MindGoal) => {
    if (!goal.id || !window.confirm('정말 삭제하시겠습니까?')) return
    await db.mindGoals.delete(goal.id)
    setEditingGoal(null)
  }

  const markGoalPracticed = async (goal: MindGoal) => {
    if (!goal.id || goalPracticedToday(goal)) return
    await db.mindGoals.update(goal.id, {
      practiceLog: [...(goal.practiceLog ?? []), Date.now()],
    })
  }

  const renderRoutineCard = (routine: MindsetRoutine) => (
    <Card key={routine.id} className="surface p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{routine.title}</h3>
          {routine.cue ? <p className="text-sm text-slate-600">{routine.cue}</p> : null}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setEditingRoutine({ kind: routine.kind, routine })}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
          >
            편집
          </button>
          <button
            type="button"
            onClick={() => void removeRoutine(routine)}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
          >
            삭제
          </button>
        </div>
      </div>
      {routine.steps.length > 0 ? (
        <ol className="mb-3 list-decimal space-y-1 pl-5 text-sm text-slate-700">
          {routine.steps.map((step, index) => (
            <li key={`${routine.id}-step-${index}`}>{step}</li>
          ))}
        </ol>
      ) : null}
      {routine.checklist.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {routine.checklist.map((item, index) => (
            <Badge key={`${routine.id}-check-${index}`}>{item}</Badge>
          ))}
        </div>
      ) : null}
      {routine.visualization ? (
        <p className="text-sm text-slate-600">
          <span className="font-medium">시각화:</span> {routine.visualization}
        </p>
      ) : null}
      {routine.breathing ? (
        <p className="text-sm text-slate-600">
          <span className="font-medium">호흡:</span> {routine.breathing}
        </p>
      ) : null}
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">이번 주 실천 {practiceCountThisWeek(routine)}회</span>
        <button
          type="button"
          onClick={() => void markPracticed(routine)}
          disabled={!routine.id || practicedToday(routine)}
          className={cx(
            'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
            practicedToday(routine)
              ? 'border border-emerald-300 bg-emerald-50 text-emerald-700'
              : 'bg-emerald-600 text-white hover:bg-emerald-700',
          )}
        >
          {practicedToday(routine) ? '오늘 실행 완료' : '오늘 실행'}
        </button>
      </div>
    </Card>
  )

  const renderCopingCard = (plan: CopingPlan) => (
    <Card key={plan.id} className="surface p-4">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Badge color="emerald">If</Badge>
          <h3 className="mt-1 text-sm font-semibold text-slate-900">{plan.situation}</h3>
          <p className="mt-2 text-sm text-slate-700">
            <Badge color="slate">Then</Badge> <span className="ml-1">{plan.action}</span>
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setEditingCoping({ plan })}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
          >
            편집
          </button>
          <button
            type="button"
            onClick={() => void removeCoping(plan)}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
          >
            삭제
          </button>
        </div>
      </div>
    </Card>
  )

  const renderGoalCard = (goal: MindGoal) => (
    <Card key={goal.id} className="surface p-4">
      <div className="mb-2 flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-900">{goal.title}</h3>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => setEditingGoal({ goal })}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
          >
            편집
          </button>
          <button
            type="button"
            onClick={() => void removeGoal(goal)}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
          >
            삭제
          </button>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">
          이번 주 실천 {goalCountThisWeek(goal)}회
          {goal.weeklyTargetCount ? ` / 목표 ${goal.weeklyTargetCount}회` : ''}
        </span>
        <button
          type="button"
          onClick={() => void markGoalPracticed(goal)}
          disabled={!goal.id || goalPracticedToday(goal)}
          className={cx(
            'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
            goalPracticedToday(goal)
              ? 'border border-emerald-300 bg-emerald-50 text-emerald-700'
              : 'bg-emerald-600 text-white hover:bg-emerald-700',
          )}
        >
          {goalPracticedToday(goal) ? '오늘 실천 완료' : '오늘 실천'}
        </button>
      </div>
    </Card>
  )

  return (
    <div>
      <PageHeader
        title="🧠 멘탈 코칭"
        description="경기 전 루틴, 실수 후 리셋, 압박 대처 플랜, 마인드 목표로 멘탈도 훈련해요."
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/prep">
              <Button>⏱️ 3분 멘탈 준비</Button>
            </Link>
            <Button variant="secondary" onClick={() => setEditingRoutine({ kind: 'routine' })}>
              루틴 추가
            </Button>
            <Button variant="secondary" onClick={() => setEditingRoutine({ kind: 'reset' })}>
              리셋 카드 추가
            </Button>
          </div>
        }
      />

      {editingRoutine ? (
        <RoutineForm
          kind={editingRoutine.kind}
          initial={editingRoutine.routine}
          onSave={saveRoutineHandler}
          onCancel={() => setEditingRoutine(null)}
        />
      ) : null}

      <MindsetBriefing logs={logs ?? []} habitStreak={habitStreak} arousalZone={arousalZone} />

      <Card className="mt-6">
        <CardHeader title="오늘의 마인드 훈련" />
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap gap-2">
            {HABIT_LABELS.map((label) => {
              const checked = todayHabits.has(label)
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => void toggleHabit(label)}
                  className={cx(
                    'rounded-full border px-4 py-2 text-sm font-medium transition-colors',
                    checked
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
                  )}
                >
                  {checked ? '✓ ' : ''}
                  {label}
                </button>
              )
            })}
          </div>
          <p className="text-xs text-slate-500">
            {habitStreak > 0 ? `마인드 훈련 ${habitStreak}일 연속 🔥` : '오늘부터 5분씩만 해도 습관이 됩니다.'}
          </p>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="경기 전 루틴" />
          <div className="space-y-4 p-4">
            {routineList.length === 0 ? (
              <EmptyState title="아직 루틴이 없습니다." description="경기 전 준비 루틴을 만들어 보세요." />
            ) : (
              routineList.map(renderRoutineCard)
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="실수 후 리셋 카드" />
          <div className="space-y-4 p-4">
            {resetList.length === 0 ? (
              <EmptyState title="아직 리셋 카드가 없습니다." description="실수 후 되돌아올 절차를 만들어 보세요." />
            ) : (
              resetList.map(renderRoutineCard)
            )}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="압박 대처 플랜"
            action={
              <Button size="sm" variant="secondary" onClick={() => setEditingCoping({})}>
                플랜 추가
              </Button>
            }
          />
          <div className="space-y-4 p-4">
            {editingCoping ? (
              <CopingPlanForm initial={editingCoping.plan} onSave={saveCoping} onCancel={() => setEditingCoping(null)} />
            ) : null}
            {(copingPlans ?? []).length === 0 ? (
              <EmptyState title="아직 대처 플랜이 없습니다." description="흔들릴 만한 상황과 그때 할 행동을 미리 정해 보세요." />
            ) : (
              (copingPlans ?? []).map(renderCopingCard)
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="마인드 목표"
            action={
              <Button size="sm" variant="secondary" onClick={() => setEditingGoal({})}>
                목표 추가
              </Button>
            }
          />
          <div className="space-y-4 p-4">
            {editingGoal ? (
              <MindGoalForm initial={editingGoal.goal} onSave={saveGoal} onCancel={() => setEditingGoal(null)} />
            ) : null}
            {(mindGoals ?? []).length === 0 ? (
              <EmptyState title="아직 마인드 목표가 없습니다." description="내가 통제할 수 있는 행동 목표를 세워 보세요." />
            ) : (
              (mindGoals ?? []).map(renderGoalCard)
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="최근 멘탈 체크" />
        <div className="space-y-3 p-4">
          {recentChecks.length === 0 ? (
            <EmptyState title="멘탈 체크 기록이 없습니다." description="기록 작성 시 멘탈 체크 항목을 함께 입력해 보세요." />
          ) : (
            recentChecks.map((log) => (
              <div key={log.id} className="rounded-xl border border-slate-200 p-3">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-slate-900">{formatKoreanDate(log.date)}</span>
                  {log.mind.confidence ? <Badge color="emerald">자신감 {log.mind.confidence}</Badge> : null}
                  {log.mind.focus ? <Badge color="sky">집중 {log.mind.focus}</Badge> : null}
                  {log.mind.stress ? <Badge color="amber">스트레스 {log.mind.stress}</Badge> : null}
                  {log.mind.arousal ? <Badge color="red">각성도 {log.mind.arousal}</Badge> : null}
                  {log.mind.emotions.map((emotion) => (
                    <Badge key={emotion}>{emotion}</Badge>
                  ))}
                </div>
                {log.mind.memo ? <p className="text-sm text-slate-600">{log.mind.memo}</p> : null}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  )
}
