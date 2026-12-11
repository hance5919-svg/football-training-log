import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm, type Resolver, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { BoardVector, LogEntry, MatchScene, TrainingSegment } from '../db/types'
import { logSchema, type LogFormValues } from '../lib/schemas'
import { emptyBoard } from '../lib/board'
import { exportBoardImage } from '../lib/boardImage'
import { todayISO } from '../lib/date'
import { parseList } from '../lib/utils'
import { DualInputTextarea } from './DualInputTextarea'
import { MatchScenesEditor } from './MatchScenesEditor'
import { TacticBoard } from './TacticBoard'
import { TrainingSegmentsEditor } from './TrainingSegmentsEditor'
import { Badge, Button, Card, CardHeader, Input, Label, Select } from './ui'

interface LogFormProps {
  existing?: LogEntry
  fixedKind?: 'training' | 'match'
  onSubmit: (
    entry: Omit<LogEntry, 'id' | 'createdAt' | 'updatedAt'>,
    options?: { openTacticAfterSave?: boolean },
  ) => void | Promise<void>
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

function hasBoardContent(board: BoardVector): boolean {
  return (
    board.players.length > 0 ||
    board.strokes.length > 0 ||
    board.arrows.length > 0 ||
    board.texts.length > 0
  )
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
  const [trainingBoard, setTrainingBoard] = useState<BoardVector>(() => existing?.boardVector ?? emptyBoard())
  const [showTrainingBoard, setShowTrainingBoard] = useState<boolean>(
    () => Boolean(existing?.boardVector && hasBoardContent(existing.boardVector)) || existing?.type === 'tactical',
  )
  const [handwriting, setHandwriting] = useState<Record<string, string>>(() => existing?.handwriting ?? {})
  const trainingBoardRef = useRef<SVGSVGElement | null>(null)
  const openTacticRef = useRef(false)

  const linkedTactics = useLiveQuery(async () => {
    if (!existing?.id) return []
    return db.tacticNotes.where('entryId').equals(existing.id).toArray()
  }, [existing?.id])

  useEffect(() => {
    reset(defaults)
    setSegments(existing?.segments ?? [])
    setScenes(existing?.scenes ?? [])
    setTrainingBoard(existing?.boardVector ?? emptyBoard())
    setShowTrainingBoard(
      Boolean(existing?.boardVector && hasBoardContent(existing.boardVector)) || existing?.type === 'tactical',
    )
    setHandwriting(existing?.handwriting ?? {})
  }, [defaults, reset, existing])

  const kind = watch('kind')
  const type = watch('type')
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
    let boardVector: BoardVector | undefined
    let boardThumb: string | undefined
    if (values.kind === 'training' && (showTrainingBoard || values.type === 'tactical') && hasBoardContent(trainingBoard)) {
      boardVector = trainingBoard
      if (trainingBoardRef.current) {
        try {
          const exported = await exportBoardImage(trainingBoardRef.current)
          boardThumb = exported.thumb
        } catch {
          // ignore export failure on older webviews
        }
      }
    }

    const cleanHandwriting = Object.keys(handwriting).length > 0 ? handwriting : undefined
    const shouldOpenTactic = openTacticRef.current
    openTacticRef.current = false

    await onSubmit(
      {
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
        boardVector,
        boardThumb,
        handwriting: cleanHandwriting,
      },
      { openTacticAfterSave: shouldOpenTactic },
    )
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

      {kind === 'training' ? (
        <Card>
          <CardHeader
            title="전술 훈련 그림 설명"
            action={
              type !== 'tactical' ? (
                <button
                  type="button"
                  onClick={() => setShowTrainingBoard((v) => !v)}
                  className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {showTrainingBoard ? '그림 접기' : '그림 설명 추가'}
                </button>
              ) : null
            }
          />
          {type === 'tactical' || showTrainingBoard ? (
            <div className="space-y-3 p-2 sm:p-4">
              <p className="px-2 text-xs text-slate-500">
                전술 훈련 상황이나 움직임을 간단히 그려서 남겨보세요. (상세 포메이션·원칙 분석은 경기 기록의 전술 노트를 활용하세요.)
              </p>
              <TacticBoard value={trainingBoard} onChange={setTrainingBoard} svgRef={trainingBoardRef} />
            </div>
          ) : (
            <div className="p-4 text-xs text-slate-500">
              훈련 유형에서 <strong>전술 훈련</strong>을 선택하거나 우측 <strong>그림 설명 추가</strong> 버튼을 누르면 전술판을 바로 그릴 수 있습니다.
            </div>
          )}
        </Card>
      ) : null}

      {kind === 'match' ? (
        <Card>
          <CardHeader
            title="경기 전술 노트"
            action={
              existing?.id ? (
                <Link to={`/tactics/new?entryId=${existing.id}`}>
                  <Button type="button" variant="secondary">
                    + 전술 노트 작성
                  </Button>
                </Link>
              ) : null
            }
          />
          <div className="p-4">
            {existing?.id ? (
              linkedTactics && linkedTactics.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {linkedTactics.map((note) => (
                    <div key={note.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
                      <div className="min-w-0">
                        <div className="mb-1 flex flex-wrap items-center gap-1.5">
                          <Badge color="emerald">{note.category}</Badge>
                          <Badge>{note.formation}</Badge>
                        </div>
                        <p className="truncate text-sm font-semibold text-slate-900">{note.title}</p>
                        {note.principle ? (
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{note.principle}</p>
                        ) : null}
                      </div>
                      <Link
                        to={`/tactics/${note.id}`}
                        className="shrink-0 rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100"
                      >
                        열기
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  이 경기에 연결된 전술 노트가 아직 없습니다. 우측 상단 <strong>+ 전술 노트 작성</strong> 버튼으로 추가해 보세요.
                </p>
              )
            ) : (
              <p className="text-sm text-slate-500">
                아래 <strong>저장 후 전술 노트 작성</strong> 버튼을 누르면 경기 기록 저장과 동시에 이 경기의 전술 노트를 바로 작성할 수 있습니다.
              </p>
            )}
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
        <div className="flex flex-wrap gap-2">
          {kind === 'match' && !existing?.id ? (
            <Button
              type="submit"
              variant="secondary"
              disabled={isSubmitting}
              onClick={() => {
                openTacticRef.current = true
              }}
            >
              저장 후 전술 노트 작성
            </Button>
          ) : null}
          <Button
            type="submit"
            disabled={isSubmitting}
            onClick={() => {
              openTacticRef.current = false
            }}
          >
            {isSubmitting ? '저장 중...' : '저장'}
          </Button>
        </div>
      </div>
    </form>
  )
}
