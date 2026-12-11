import { useEffect, useMemo, useState, type Ref } from 'react'
import { useForm, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { BoardVector, TacticNote } from '../db/types'
import { tacticSchema, type TacticFormValues } from '../lib/schemas'
import { FORMATION_OPTIONS } from '../lib/board'
import { todayISO } from '../lib/date'
import { parseList } from '../lib/utils'
import { TacticBoard } from './TacticBoard'
import { DualInputTextarea } from './DualInputTextarea'
import { Button, Card, CardHeader, Input, Label, Select } from './ui'

const CATEGORY_OPTIONS = [
  '빌드업',
  '공격 전개',
  '마무리',
  '압박',
  '수비 블록',
  '공수 전환',
  '세트피스',
]

interface TacticNoteFormProps {
  existing?: TacticNote
  entryId?: number
  board: BoardVector
  onBoardChange: (board: BoardVector) => void
  boardRef: Ref<SVGSVGElement>
  onSubmit: (note: Omit<TacticNote, 'id' | 'createdAt' | 'updatedAt'>) => void | Promise<void>
  onDelete?: () => void
}

function toDefaultValues(existing?: TacticNote): TacticFormValues {
  return {
    date: existing?.date ?? todayISO(),
    title: existing?.title ?? '',
    category: existing?.category ?? '빌드업',
    formation: existing?.formation ?? '4-3-3',
    opponentFormation: existing?.opponentFormation ?? '',
    situation: existing?.situation ?? '',
    principle: existing?.principle ?? '',
    unitRole: existing?.unitRole ?? '',
    myRole: existing?.myRole ?? '',
    goodScene: existing?.goodScene ?? '',
    problemScene: existing?.problemScene ?? '',
    nextAction: existing?.nextAction ?? '',
    tagsInput: existing?.tags.join(', ') ?? '',
  }
}

export function TacticNoteForm({
  existing,
  entryId,
  board,
  onBoardChange,
  boardRef,
  onSubmit,
  onDelete,
}: TacticNoteFormProps) {
  const defaults = useMemo(() => toDefaultValues(existing), [existing])
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TacticFormValues>({
    resolver: zodResolver(tacticSchema),
    defaultValues: defaults,
  })

  const formationValue = watch('formation')
  const [isCustomFormation, setIsCustomFormation] = useState(
    () => Boolean(defaults.formation && !FORMATION_OPTIONS.includes(defaults.formation)),
  )
  const [handwriting, setHandwriting] = useState<Record<string, string>>(() => existing?.handwriting ?? {})

  useEffect(() => {
    reset(defaults)
    setIsCustomFormation(Boolean(defaults.formation && !FORMATION_OPTIONS.includes(defaults.formation)))
    setHandwriting(existing?.handwriting ?? {})
  }, [defaults, reset, existing])

  const setHandwritingField = (field: string, value: string | undefined) => {
    setHandwriting((prev) => {
      const next = { ...prev }
      if (value) next[field] = value
      else delete next[field]
      return next
    })
  }

  const submit: SubmitHandler<TacticFormValues> = async (values) => {
    const cleanHandwriting = Object.keys(handwriting).length > 0 ? handwriting : undefined
    await onSubmit({
      entryId: existing?.entryId ?? entryId,
      date: values.date,
      title: values.title.trim(),
      category: values.category,
      formation: values.formation.trim(),
      opponentFormation: values.opponentFormation?.trim() || undefined,
      situation: values.situation?.trim() || undefined,
      principle: values.principle?.trim() || undefined,
      unitRole: values.unitRole?.trim() || undefined,
      myRole: values.myRole?.trim() || undefined,
      goodScene: values.goodScene?.trim() || undefined,
      problemScene: values.problemScene?.trim() || undefined,
      nextAction: values.nextAction?.trim() || undefined,
      tags: parseList(values.tagsInput),
      boardVector: board,
      handwriting: cleanHandwriting,
    })
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6">
      <Card>
        <CardHeader title="전술 보드" />
        <div className="p-2 sm:p-4">
          <TacticBoard value={board} onChange={onBoardChange} svgRef={boardRef} />
        </div>
      </Card>

      <Card>
        <CardHeader title="전술 노트" />
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="date">날짜</Label>
            <Input id="date" type="date" {...register('date')} />
          </div>
          <div>
            <Label htmlFor="title">제목</Label>
            <Input id="title" {...register('title')} />
          </div>
          <div>
            <Label htmlFor="category">전술 분류</Label>
            <Select id="category" {...register('category')}>
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="formation-select">우리 포메이션</Label>
            <Select
              id="formation-select"
              value={isCustomFormation ? '__custom__' : FORMATION_OPTIONS.includes(formationValue) ? formationValue : '__custom__'}
              onChange={(event) => {
                const selected = event.target.value
                if (selected === '__custom__') {
                  setIsCustomFormation(true)
                  if (FORMATION_OPTIONS.includes(formationValue)) {
                    setValue('formation', '', { shouldValidate: true })
                  }
                } else {
                  setIsCustomFormation(false)
                  setValue('formation', selected, { shouldValidate: true })
                }
              }}
            >
              {FORMATION_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
              <option value="__custom__">직접 입력...</option>
            </Select>
            {isCustomFormation ? (
              <Input
                id="formation"
                placeholder="예) 3-4-2-1, 4-2-2-2"
                className="mt-2"
                {...register('formation')}
              />
            ) : null}
          </div>
          <div>
            <Label htmlFor="opponentFormation">상대 포메이션</Label>
            <Input id="opponentFormation" placeholder="예) 4-2-3-1" {...register('opponentFormation')} />
          </div>
          <div className="sm:col-span-2">
            <DualInputTextarea
              id="situation"
              label="전술 상황"
              rows={2}
              placeholder="예) 상대 풀백이 안쪽으로 컷인할 때"
              handwritingValue={handwriting.situation}
              onHandwritingChange={(val) => setHandwritingField('situation', val)}
              {...register('situation')}
            />
          </div>
          <div className="sm:col-span-2">
            <DualInputTextarea
              id="principle"
              label="팀 전체 원칙"
              hint="팀 전체가 이 상황에서 지키는 규칙"
              rows={2}
              placeholder="예) 공을 잃으면 6초 안에 압박을 시작한다"
              handwritingValue={handwriting.principle}
              onHandwritingChange={(val) => setHandwritingField('principle', val)}
              {...register('principle')}
            />
          </div>
          <div>
            <DualInputTextarea
              id="unitRole"
              label="그룹별 역할"
              hint="수비 라인·미드필드 등 함께 움직이는 그룹 단위"
              rows={3}
              placeholder="예) 프론트 3은 빌드업 각도를 좁히고, 미드필드는 하프스페이스를 닫는다"
              handwritingValue={handwriting.unitRole}
              onHandwritingChange={(val) => setHandwritingField('unitRole', val)}
              {...register('unitRole')}
            />
          </div>
          <div>
            <DualInputTextarea
              id="myRole"
              label="내 역할"
              hint="그 안에서 내 포지션이 할 행동"
              rows={3}
              placeholder="예) LWB는 상대 윙어를 바깥으로 몰아넣는다"
              handwritingValue={handwriting.myRole}
              onHandwritingChange={(val) => setHandwritingField('myRole', val)}
              {...register('myRole')}
            />
          </div>
          <div>
            <DualInputTextarea
              id="goodScene"
              label="잘된 장면"
              rows={3}
              placeholder="예) 전반 18분, 트리거에 맞춰 압박해 턴오버 성공"
              handwritingValue={handwriting.goodScene}
              onHandwritingChange={(val) => setHandwritingField('goodScene', val)}
              {...register('goodScene')}
            />
          </div>
          <div>
            <DualInputTextarea
              id="problemScene"
              label="문제가 된 장면"
              rows={3}
              placeholder="예) 후반 63분, 압박 시작이 늦어 중앙 패스 허용"
              handwritingValue={handwriting.problemScene}
              onHandwritingChange={(val) => setHandwritingField('problemScene', val)}
              {...register('problemScene')}
            />
          </div>
          <div className="sm:col-span-2">
            <DualInputTextarea
              id="nextAction"
              label="다음에 해볼 것"
              rows={2}
              placeholder="예) 트리거 신호에 즉시 전진 스텝 — 다음 훈련에서 반복"
              handwritingValue={handwriting.nextAction}
              onHandwritingChange={(val) => setHandwritingField('nextAction', val)}
              {...register('nextAction')}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="tagsInput">태그 (쉼표로 구분)</Label>
            <Input id="tagsInput" placeholder="역압박, 트리거" {...register('tagsInput')} />
          </div>
        </div>
        {errors.title || errors.category || errors.formation || errors.date ? (
          <div className="border-t border-slate-200 px-4 py-2 text-sm text-red-600">
            {errors.title?.message ?? errors.category?.message ?? errors.formation?.message ?? errors.date?.message}
          </div>
        ) : null}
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
