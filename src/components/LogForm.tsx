import { useEffect, useMemo, useState } from 'react'
import { useForm, type Resolver, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { LogEntry, MatchScene, TrainingSegment } from '../db/types'
import { logSchema, type LogFormValues } from '../lib/schemas'
import { todayISO } from '../lib/date'
import { parseList } from '../lib/utils'
import { DualInputTextarea } from './DualInputTextarea'
import { MatchScenesEditor } from './MatchScenesEditor'
import { TrainingSegmentsEditor } from './TrainingSegmentsEditor'
import { Button, Card, CardHeader, Input, Label, Select } from './ui'

interface LogFormProps {
  existing?: LogEntry
  fixedKind?: 'training' | 'match'
  onSubmit: (entry: Omit<LogEntry, 'id' | 'createdAt' | 'updatedAt'>) => void | Promise<void>
  onDelete?: () => void
}

function toDefaultValues(existing?: LogEntry, fixedKind?: 'training' | 'match'): LogFormValues {
  const kind = existing?.kind ?? fixedKind ?? 'training'
  return {
    kind,
    date: existing?.date ?? todayISO(),
    title: existing?.title ?? '',
    type: existing?.type ?? 'team',
    minutes: existing?.minutes ?? (kind === 'match' ? 90 : 60),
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
      painArea: existing?.condition.painArea ?? '',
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
  }
}

export function LogForm({ existing, fixedKind, onSubmit, onDelete }: LogFormProps) {
  const defaults = useMemo(() => toDefaultValues(existing, fixedKind), [existing, fixedKind])
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LogFormValues>({
    resolver: zodResolver(logSchema) as unknown as Resolver<LogFormValues>,
    defaultValues: defaults,
  })

  const [segments, setSegments] = useState<TrainingSegment[]>(existing?.segments ?? [])
  const [scenes, setScenes] = useState<MatchScene[]>(existing?.scenes ?? [])
  const [handwriting, setHandwriting] = useState<Record<string, string>>(() => existing?.handwriting ?? {})

  useEffect(() => {
    reset(defaults)
    setSegments(existing?.segments ?? [])
    setScenes(existing?.scenes ?? [])
    setHandwriting(existing?.handwriting ?? {})
  }, [defaults, reset, existing])

  const kind = watch('kind')
  const minutes = Number(watch('minutes')) || 0
  const rpe = Number(watch('rpe')) || 0
  const load = Math.round(minutes * rpe)

  const setHandwritingField = (field: string, value: string | undefined) => {
    setHandwriting((prev) => {
      const next = { ...prev }
      if (value) next[field] = value
      else delete next[field]
      return next
    })
  }

  const submit: SubmitHandler<LogFormValues> = async (values) => {
    const cleanHandwriting = Object.keys(handwriting).length > 0 ? handwriting : undefined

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
        painArea: values.condition.painArea?.trim() || undefined,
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
      boardVector: existing?.boardVector,
      boardThumb: existing?.boardThumb,
      handwriting: cleanHandwriting,
    })
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6">
      <Card>
        <CardHeader title="기본 기록" />
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          {fixedKind ? (
            <input type="hidden" {...register('kind')} />
          ) : (
            <div>
              <Label htmlFor="kind">기록 종류</Label>
              <Select id="kind" {...register('kind')}>
                <option value="training">훈련</option>
                <option value="match">경기</option>
              </Select>
            </div>
          )}
          <div>
            <Label htmlFor="date">날짜</Label>
            <Input id="date" type="date" {...register('date')} />
          </div>
          <div>
            <Label htmlFor="title">제목</Label>
            <Input
              id="title"
              placeholder={kind === 'match' ? '예) OO고 주말리그 경기' : '예) 팀 전술 훈련'}
              {...register('title')}
            />
          </div>
          <div>
            <Label htmlFor="type">{kind === 'match' ? '경기 유형' : '훈련 유형'}</Label>
            <Select id="type" {...register('type')}>
              {kind === 'match' ? (
                <>
                  <option value="team">공식 경기 / 리그</option>
                  <option value="individual">연습 경기 / 친선전</option>
                  <option value="gym">자체 청백전</option>
                  <option value="recovery">토너먼트 / 컵 대회</option>
                </>
              ) : (
                <>
                  <option value="team">팀 훈련</option>
                  <option value="individual">개인 훈련</option>
                  <option value="tactical">전술 훈련</option>
                  <option value="gym">웨이트</option>
                  <option value="recovery">회복</option>
                </>
              )}
            </Select>
          </div>
          <div>
            <Label htmlFor="minutes">{kind === 'match' ? '경기 시간(분)' : '훈련 시간(분)'}</Label>
            <Input id="minutes" type="number" min={0} max={600} step={5} {...register('minutes')} />
          </div>
          <div>
            <Label htmlFor="rpe">주관적 강도 RPE(1~10)</Label>
            <Input id="rpe" type="number" min={1} max={10} step={1} {...register('rpe')} />
            <p className="mt-1 text-xs text-slate-500">
              {kind === 'match' ? '자동 경기 부하' : '자동 훈련 부하'}: {load}
            </p>
          </div>
        </div>
        {errors.date || errors.minutes || errors.rpe ? (
          <div className="border-t border-slate-200 px-4 py-2 text-sm text-red-600">
            {errors.date?.message ?? errors.minutes?.message ?? errors.rpe?.message}
          </div>
        ) : null}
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
          <DualInputTextarea
            id="content"
            label="요약 메모"
            rows={3}
            placeholder="전체를 한두 줄로 요약 (선택)"
            handwritingValue={handwriting.content}
            onHandwritingChange={(val) => setHandwritingField('content', val)}
            {...register('content')}
          />
          <div>
            <Label htmlFor="tagsInput">태그 (쉼표로 구분)</Label>
            <Input id="tagsInput" placeholder="빌드업, 역압박" {...register('tagsInput')} />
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
            <Label htmlFor="pain" className="mt-0">통증 있음</Label>
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="painArea">통증 부위·메모</Label>
            <Input id="painArea" placeholder="예) 오른쪽 햄스트링" {...register('condition.painArea')} />
          </div>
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
          <div className="sm:col-span-4">
            <DualInputTextarea
              id="memo"
              label="짧은 회고"
              rows={3}
              handwritingValue={handwriting.mindMemo}
              onHandwritingChange={(val) => setHandwritingField('mindMemo', val)}
              {...register('mind.memo')}
            />
          </div>
        </div>
        {errors.mind?.confidence || errors.mind?.focus || errors.mind?.stress ? (
          <div className="border-t border-slate-200 px-4 py-2 text-sm text-red-600">
            {errors.mind.confidence?.message ?? errors.mind.focus?.message ?? errors.mind.stress?.message}
          </div>
        ) : null}
      </Card>

      <Card>
        <CardHeader title="회고" />
        <div className="space-y-4 p-4">
          <DualInputTextarea
            id="strengths"
            label="잘한 점"
            rows={3}
            handwritingValue={handwriting.strengths}
            onHandwritingChange={(val) => setHandwritingField('strengths', val)}
            {...register('strengths')}
          />
          <DualInputTextarea
            id="improvements"
            label="보완할 점"
            rows={3}
            handwritingValue={handwriting.improvements}
            onHandwritingChange={(val) => setHandwritingField('improvements', val)}
            {...register('improvements')}
          />
          <DualInputTextarea
            id="nextAction"
            label="다음 실천 과제"
            rows={2}
            handwritingValue={handwriting.nextAction}
            onHandwritingChange={(val) => setHandwritingField('nextAction', val)}
            {...register('nextAction')}
          />
          <DualInputTextarea
            id="coachFeedback"
            label="코치 피드백"
            rows={3}
            handwritingValue={handwriting.coachFeedback}
            onHandwritingChange={(val) => setHandwritingField('coachFeedback', val)}
            {...register('coachFeedback')}
          />
          {kind === 'match' ? (
            <div>
              <Label htmlFor="selfAssessment">자체 평가</Label>
              <Input id="selfAssessment" placeholder="예) 7/10" {...register('selfAssessment')} />
            </div>
          ) : null}
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {onDelete ? (
          <Button type="button" variant="danger" onClick={onDelete}>
            삭제
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? '저장 중...' : '저장'}
        </Button>
      </div>
    </form>
  )
}
