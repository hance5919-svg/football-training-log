import { useEffect, useMemo, useState } from 'react'
import { useForm, type Resolver, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { LogEntry, MatchScene, PdcaCheck, TrainingSegment } from '../db/types'
import { logSchema, type LogFormValues } from '../lib/schemas'
import { todayISO } from '../lib/date'
import { parseList } from '../lib/utils'
import { FOCUS_AREAS, GOOD_CHIPS, IMPROVE_CHIPS, NEXT_CHIPS } from '../lib/pdca'
import { ExperimentCheck, GoalPlan, PrevActionCheck, usePdcaContext } from './PdcaFields'
import { MatchScenesEditor } from './MatchScenesEditor'
import { TrainingSegmentsEditor } from './TrainingSegmentsEditor'
import { Button, Card, CardHeader, ChipPicker, Input, Label, ScorePicker, Select, Textarea } from './ui'

interface LogFormProps {
  existing?: LogEntry
  onSubmit: (entry: Omit<LogEntry, 'id' | 'createdAt' | 'updatedAt'>) => void | Promise<void>
  onDelete?: () => void
}

function toDefaultValues(existing?: LogEntry): LogFormValues {
  return {
    kind: existing?.kind ?? 'training',
    date: existing?.date ?? todayISO(),
    title: existing?.title ?? '',
    type: existing?.type ?? 'team',
    minutes: existing?.minutes ?? 60,
    rpe: existing?.rpe ?? 6,
    opponent: existing?.opponent ?? '',
    result: existing?.result,
    playedMinutes: existing?.playedMinutes,
    position: existing?.position ?? '',
    goals: existing?.goals,
    assists: existing?.assists,
    content: existing?.content ?? '',
    strengths: existing?.strengths ?? '',
    improvements: existing?.improvements ?? '',
    nextAction: existing?.nextAction ?? '',
    coachFeedback: existing?.coachFeedback ?? '',
    tagsInput: existing?.tags.join(', ') ?? '',
    condition: {
      sleepHours: existing?.condition.sleepHours,
      fatigue: existing?.condition.fatigue,
      soreness: existing?.condition.soreness,
      pain: existing?.condition.pain ?? false,
    },
    mind: {
      confidence: existing?.mind.confidence,
      focus: existing?.mind.focus,
      stress: existing?.mind.stress,
      arousal: existing?.mind.arousal,
      emotionsInput: existing?.mind.emotions.join(', ') ?? '',
      memo: existing?.mind.memo ?? '',
    },
    videoUrl: existing?.videoUrl ?? '',
    selfAssessment: existing?.selfAssessment ?? '',
    goal: existing?.goal ?? '',
  }
}

export function LogForm({ existing, onSubmit, onDelete }: LogFormProps) {
  const defaults = useMemo(() => toDefaultValues(existing), [existing])
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LogFormValues>({
    resolver: zodResolver(logSchema) as unknown as Resolver<LogFormValues>,
    defaultValues: defaults,
  })

  const [segments, setSegments] = useState<TrainingSegment[]>(existing?.segments ?? [])
  const [scenes, setScenes] = useState<MatchScene[]>(existing?.scenes ?? [])
  const [goalScore, setGoalScore] = useState<number | undefined>(existing?.goalScore)
  const [prevCheck, setPrevCheck] = useState<PdcaCheck | undefined>(existing?.prevCheck)
  const [experimentDone, setExperimentDone] = useState<boolean | undefined>(existing?.experimentDone)

  useEffect(() => {
    reset(defaults)
    setSegments(existing?.segments ?? [])
    setScenes(existing?.scenes ?? [])
    setGoalScore(existing?.goalScore)
    setPrevCheck(existing?.prevCheck)
    setExperimentDone(existing?.experimentDone)
  }, [defaults, reset, existing])

  const date = watch('date')
  const pdca = usePdcaContext(existing?.id, date)
  const experiment = existing?.experimentId !== undefined && pdca?.experiment?.id !== existing.experimentId ? undefined : pdca?.experiment
  const goal = watch('goal') ?? ''
  const tags = parseList(watch('tagsInput'))

  const appendText = (field: 'strengths' | 'improvements' | 'nextAction', text: string) => {
    const current = (getValues(field) ?? '').trim()
    setValue(field, current ? `${current}\n${text}` : text)
  }
  const toggleTag = (tag: string) => {
    const next = tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag]
    setValue('tagsInput', next.join(', '))
  }

  const kind = watch('kind')
  const minutes = Number(watch('minutes')) || 0
  const rpe = Number(watch('rpe')) || 0
  const load = Math.round(minutes * rpe)

  const submit: SubmitHandler<LogFormValues> = async (values) => {
    await onSubmit({
      kind: values.kind,
      date: values.date,
      title: values.title?.trim() || undefined,
      type: values.type,
      minutes: Number(values.minutes),
      rpe: Number(values.rpe),
      opponent: values.opponent?.trim() || undefined,
      result: values.result,
      playedMinutes: values.playedMinutes === undefined ? undefined : Number(values.playedMinutes),
      position: values.position?.trim() || undefined,
      goals: values.goals === undefined ? undefined : Number(values.goals),
      assists: values.assists === undefined ? undefined : Number(values.assists),
      content: values.content?.trim() || undefined,
      strengths: values.strengths?.trim() || undefined,
      improvements: values.improvements?.trim() || undefined,
      nextAction: values.nextAction?.trim() || undefined,
      coachFeedback: values.coachFeedback?.trim() || undefined,
      tags: parseList(values.tagsInput),
      condition: {
        sleepHours: values.condition.sleepHours,
        fatigue: values.condition.fatigue,
        soreness: values.condition.soreness,
        pain: values.condition.pain ?? false,
      },
      mind: {
        confidence: values.mind.confidence,
        focus: values.mind.focus,
        stress: values.mind.stress,
        arousal: values.mind.arousal,
        emotions: parseList(values.mind.emotionsInput),
        memo: values.mind.memo?.trim() || undefined,
      },
      videoUrl: values.videoUrl?.trim() || undefined,
      selfAssessment: values.selfAssessment?.trim() || undefined,
      segments: segments.length > 0 ? segments : undefined,
      scenes: scenes.length > 0 ? scenes : undefined,
      goal: values.goal?.trim() || undefined,
      goalScore,
      prevCheck,
      experimentId: experiment?.id ?? existing?.experimentId,
      experimentDone: experiment || existing?.experimentId !== undefined ? Boolean(experimentDone) : undefined,
      quick: existing?.quick,
    })
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6">
      <Card>
        <CardHeader title="기본 기록" />
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="kind">기록 종류</Label>
            <Select id="kind" {...register('kind')}>
              <option value="training">훈련</option>
              <option value="match">경기</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="date">날짜</Label>
            <Input id="date" type="date" {...register('date')} />
          </div>
          <div>
            <Label htmlFor="title">제목</Label>
            <Input id="title" placeholder="예) 팀 전술 훈련" {...register('title')} />
          </div>
          <div>
            <Label htmlFor="type">훈련 유형</Label>
            <Select id="type" {...register('type')}>
              <option value="team">팀 훈련</option>
              <option value="individual">개인 훈련</option>
              <option value="gym">웨이트</option>
              <option value="recovery">회복</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="minutes">훈련 시간(분)</Label>
            <Input id="minutes" type="number" min={0} max={600} step={5} {...register('minutes')} />
          </div>
          <div>
            <Label htmlFor="rpe">주관적 강도 RPE(1~10)</Label>
            <Input id="rpe" type="number" min={1} max={10} step={1} {...register('rpe')} />
            <p className="mt-1 text-xs text-slate-500">
              자동 훈련 부하: {load}
            </p>
          </div>
        </div>
        {errors.date || errors.minutes || errors.rpe ? (
          <div className="border-t border-slate-200 px-4 py-2 text-sm text-red-600">
            {errors.date?.message ?? errors.minutes?.message ?? errors.rpe?.message}
          </div>
        ) : null}
      </Card>

      <Card>
        <CardHeader title="🔁 PDCA · 목표와 검증" />
        <div className="space-y-4 p-4">
          <PrevActionCheck pending={pdca?.pending ?? null} existing={existing?.prevCheck} value={prevCheck} onChange={setPrevCheck} />
          <GoalPlan context={pdca} goal={goal} onGoal={(value) => setValue('goal', value)} />
          <div>
            <Label>⭐ 목표 달성도</Label>
            <ScorePicker name="목표 달성도" value={goalScore} labels={['1', '2', '3', '4', '5']} onChange={setGoalScore} />
          </div>
          <ExperimentCheck experiment={experiment} done={experimentDone} onChange={setExperimentDone} />
        </div>
      </Card>

      {kind === 'match' ? (
        <Card>
          <CardHeader title="경기 정보" />
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="opponent">상대팀</Label>
              <Input id="opponent" {...register('opponent')} />
            </div>
            <div>
              <Label htmlFor="result">경기 결과</Label>
              <Select id="result" {...register('result')}>
                <option value="">선택</option>
                <option value="win">승</option>
                <option value="draw">무</option>
                <option value="loss">패</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="playedMinutes">출전 시간(분)</Label>
              <Input id="playedMinutes" type="number" min={0} max={200} {...register('playedMinutes')} />
            </div>
            <div>
              <Label htmlFor="position">포지션</Label>
              <Input id="position" {...register('position')} />
            </div>
            <div>
              <Label htmlFor="goals">골</Label>
              <Input id="goals" type="number" min={0} max={20} {...register('goals')} />
            </div>
            <div>
              <Label htmlFor="assists">도움</Label>
              <Input id="assists" type="number" min={0} max={20} {...register('assists')} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="videoUrl">영상 링크</Label>
              <Input id="videoUrl" placeholder="https://" {...register('videoUrl')} />
            </div>
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader title={kind === 'match' ? '경기 내용' : '훈련 내용'} />
        <div className="space-y-4 p-4">
          {kind === 'match' ? (
            <MatchScenesEditor value={scenes} onChange={setScenes} />
          ) : (
            <TrainingSegmentsEditor value={segments} onChange={setSegments} totalMinutes={minutes} />
          )}
          <div>
            <Label htmlFor="content">요약 메모</Label>
            <Textarea id="content" rows={3} placeholder="전체를 한두 줄로 요약 (선택)" {...register('content')} />
          </div>
          <div>
            <Label htmlFor="tagsInput">훈련 주제 태그</Label>
            <ChipPicker options={FOCUS_AREAS} selected={tags} onPick={toggleTag} multi />
            <Input id="tagsInput" placeholder="직접 입력도 가능 (쉼표로 구분)" {...register('tagsInput')} />
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="컨디션" />
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="sleepHours">수면 시간(시간)</Label>
            <Input id="sleepHours" type="number" min={0} max={16} step={0.5} {...register('condition.sleepHours')} />
          </div>
          <div>
            <Label htmlFor="fatigue">피로도(1~5)</Label>
            <Input id="fatigue" type="number" min={1} max={5} {...register('condition.fatigue')} />
          </div>
          <div>
            <Label htmlFor="soreness">근육통(1~5)</Label>
            <Input id="soreness" type="number" min={1} max={5} {...register('condition.soreness')} />
          </div>
          <div className="flex items-center gap-3">
            <input id="pain" type="checkbox" className="h-4 w-4 rounded border-slate-300 text-emerald-600" {...register('condition.pain')} />
            <Label htmlFor="pain" className="mt-0">몸이 불편한 곳이 있음</Label>
          </div>
          <p className="sm:col-span-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
            아픈 곳이 있다면 앱에 자세히 적기보다 코치·보호자에게 바로 말해 주세요. 부위·증상 같은 건강 정보는 앱에 저장하지 않아요.
          </p>
        </div>
        {errors.condition?.sleepHours || errors.condition?.fatigue || errors.condition?.soreness ? (
          <div className="border-t border-slate-200 px-4 py-2 text-sm text-red-600">
            {errors.condition.sleepHours?.message ?? errors.condition.fatigue?.message ?? errors.condition.soreness?.message}
          </div>
        ) : null}
      </Card>

      <Card>
        <CardHeader title="멘탈 체크" />
        <div className="grid gap-4 p-4 sm:grid-cols-4">
          <div>
            <Label htmlFor="confidence">자신감(1~5)</Label>
            <Input id="confidence" type="number" min={1} max={5} {...register('mind.confidence')} />
          </div>
          <div>
            <Label htmlFor="focus">집중도(1~5)</Label>
            <Input id="focus" type="number" min={1} max={5} {...register('mind.focus')} />
          </div>
          <div>
            <Label htmlFor="stress">스트레스(1~5)</Label>
            <Input id="stress" type="number" min={1} max={5} {...register('mind.stress')} />
          </div>
          <div>
            <Label htmlFor="arousal">각성도(1~5)</Label>
            <Input id="arousal" type="number" min={1} max={5} {...register('mind.arousal')} />
          </div>
          <div className="sm:col-span-4">
            <Label htmlFor="emotionsInput">감정 태그 (쉼표로 구분)</Label>
            <Input id="emotionsInput" placeholder="차분함, 불안, 의욕적" {...register('mind.emotionsInput')} />
          </div>
          <div className="sm:col-span-3">
            <Label htmlFor="memo">짧은 회고</Label>
            <Textarea id="memo" rows={3} {...register('mind.memo')} />
          </div>
        </div>
        {errors.mind?.confidence || errors.mind?.focus || errors.mind?.stress ? (
          <div className="border-t border-slate-200 px-4 py-2 text-sm text-red-600">
            {errors.mind.confidence?.message ?? errors.mind.focus?.message ?? errors.mind.stress?.message}
          </div>
        ) : null}
      </Card>

      <Card>
        <CardHeader title="🪞 DO · 회고 → ACT · 다음 행동" />
        <div className="space-y-4 p-4">
          <div>
            <Label htmlFor="strengths">잘한 점 👍</Label>
            <Textarea id="strengths" rows={2} {...register('strengths')} />
            <ChipPicker options={GOOD_CHIPS} onPick={(text) => appendText('strengths', text)} />
          </div>
          <div>
            <Label htmlFor="improvements">보완할 점 🔧</Label>
            <Textarea id="improvements" rows={2} {...register('improvements')} />
            <ChipPicker options={IMPROVE_CHIPS} onPick={(text) => appendText('improvements', text)} />
          </div>
          <div>
            <Label htmlFor="nextAction">다음 훈련에서 할 행동 한 가지 ➡️</Label>
            <Textarea id="nextAction" rows={2} placeholder="다음 기록을 쓸 때 실천했는지 물어볼게요" {...register('nextAction')} />
            <ChipPicker options={NEXT_CHIPS} onPick={(text) => setValue('nextAction', text)} />
          </div>
          <div>
            <Label htmlFor="coachFeedback">코치 피드백</Label>
            <Textarea id="coachFeedback" rows={3} {...register('coachFeedback')} />
          </div>
          {kind === 'match' ? (
            <div>
              <Label htmlFor="selfAssessment">자체 평가</Label>
              <Input id="selfAssessment" placeholder="예) 7/10" {...register('selfAssessment')} />
            </div>
          ) : null}
        </div>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        {onDelete ? (
          <Button type="button" variant="danger" onClick={onDelete}>
            삭제
          </Button>
        ) : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? '저장 중...' : '저장'}
        </Button>
      </div>
    </form>
  )
}
