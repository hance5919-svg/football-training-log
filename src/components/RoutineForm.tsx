import { useEffect, useState } from 'react'
import type { MindsetRoutine, RoutineKind } from '../db/types'
import { parseLines } from '../lib/utils'
import { Button, Card, CardHeader, Input, Label, Textarea } from './ui'

interface RoutineFormProps {
  kind: RoutineKind
  initial?: MindsetRoutine
  onSave: (routine: Omit<MindsetRoutine, 'id' | 'createdAt' | 'updatedAt'>) => void | Promise<void>
  onCancel: () => void
}

export function RoutineForm({ kind, initial, onSave, onCancel }: RoutineFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [cue, setCue] = useState(initial?.cue ?? '')
  const [stepsInput, setStepsInput] = useState(initial?.steps.join('\n') ?? '')
  const [checklistInput, setChecklistInput] = useState(initial?.checklist.join('\n') ?? '')
  const [visualization, setVisualization] = useState(initial?.visualization ?? '')
  const [breathing, setBreathing] = useState(initial?.breathing ?? '')
  const [active, setActive] = useState(initial?.active ?? true)

  useEffect(() => {
    setTitle(initial?.title ?? '')
    setCue(initial?.cue ?? '')
    setStepsInput(initial?.steps.join('\n') ?? '')
    setChecklistInput(initial?.checklist.join('\n') ?? '')
    setVisualization(initial?.visualization ?? '')
    setBreathing(initial?.breathing ?? '')
    setActive(initial?.active ?? true)
  }, [initial])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) return
    await onSave({
      kind,
      title: title.trim(),
      cue: cue.trim() || undefined,
      steps: parseLines(stepsInput),
      checklist: parseLines(checklistInput),
      visualization: visualization.trim() || undefined,
      breathing: breathing.trim() || undefined,
      active,
      order: initial?.order,
    })
  }

  return (
    <Card className="mb-6">
      <CardHeader title={kind === 'routine' ? '경기 전 루틴' : '실수 후 리셋 카드'} />
      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4 p-4">
        <div>
          <Label htmlFor="routine-title">제목</Label>
          <Input id="routine-title" value={title} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div>
          <Label htmlFor="routine-cue">큐워드</Label>
          <Input id="routine-cue" value={cue} onChange={(event) => setCue(event.target.value)} />
        </div>
        <div>
          <Label htmlFor="routine-steps">단계 (한 줄에 하나)</Label>
          <Textarea id="routine-steps" rows={4} value={stepsInput} onChange={(event) => setStepsInput(event.target.value)} />
        </div>
        <div>
          <Label htmlFor="routine-checklist">체크리스트 (한 줄에 하나)</Label>
          <Textarea id="routine-checklist" rows={4} value={checklistInput} onChange={(event) => setChecklistInput(event.target.value)} />
        </div>
        <div>
          <Label htmlFor="routine-visualization">시각화할 장면</Label>
          <Textarea id="routine-visualization" rows={2} value={visualization} onChange={(event) => setVisualization(event.target.value)} />
        </div>
        <div>
          <Label htmlFor="routine-breathing">호흡 패턴</Label>
          <Input id="routine-breathing" value={breathing} onChange={(event) => setBreathing(event.target.value)} />
        </div>
        <div className="flex items-center gap-3">
          <input
            id="routine-active"
            type="checkbox"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600"
          />
          <Label htmlFor="routine-active" className="mt-0">활성화</Label>
        </div>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onCancel}>
            취소
          </Button>
          <Button type="submit">저장</Button>
        </div>
      </form>
    </Card>
  )
}
