import { useState } from 'react'
import type { TrainingPhase, TrainingSegment } from '../db/types'
import { emptyBoard, hasBoardContent } from '../lib/board'
import { sumSegmentMinutes } from '../lib/stats'
import { removeById, uid, updateById } from '../lib/utils'
import { DualInputTextarea } from './DualInputTextarea'
import { TacticBoard } from './TacticBoard'
import { Button, Input, Label, Select } from './ui'

const PHASE_OPTIONS: Array<{ value: TrainingPhase; label: string }> = [
  { value: 'warmup', label: '웜업' },
  { value: 'physical', label: '피지컬' },
  { value: 'technical', label: '기술' },
  { value: 'tactical', label: '전술' },
  { value: 'scrimmage', label: '실전(스림·매치)' },
  { value: 'cooldown', label: '쿨다운' },
]

interface TrainingSegmentsEditorProps {
  value: TrainingSegment[]
  onChange: (next: TrainingSegment[]) => void
  totalMinutes?: number
}

export function TrainingSegmentsEditor({ value, onChange, totalMinutes = 0 }: TrainingSegmentsEditorProps) {
  const [openBoards, setOpenBoards] = useState<Record<string, boolean>>({})

  const addSegment = () => {
    onChange([...value, { id: uid('segment'), phase: 'technical', minutes: 15 }])
  }

  const update = (id: string, patch: Partial<TrainingSegment>) => {
    onChange(updateById(value, id, (item) => ({ ...item, ...patch })))
  }

  const remove = (id: string) => {
    onChange(removeById(value, id))
  }

  const toggleBoard = (id: string) => {
    setOpenBoards((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const total = sumSegmentMinutes(value)
  const mismatch = totalMinutes > 0 && total > 0 && total !== totalMinutes

  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-700">단계별 구성</p>
        <Button type="button" size="sm" variant="secondary" onClick={addSegment}>
          단계 추가
        </Button>
      </div>

      {value.length === 0 ? (
        <p className="text-xs text-slate-500">
          단계를 추가해 웜업·피지컬·기술·전술 등으로 나누고, 필요 시 단계별 훈련 그림 설명을 함께 남길 수 있습니다.
        </p>
      ) : (
        <div className="space-y-3">
          {value.map((segment) => {
            const hasDrawing = hasBoardContent(segment.boardVector)
            const isBoardOpen = openBoards[segment.id] ?? hasDrawing
            return (
              <div key={segment.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="grid gap-2 sm:grid-cols-[1fr_90px_90px_auto] sm:items-end">
                  <div>
                    <Label>단계</Label>
                    <Select
                      value={segment.phase}
                      onChange={(event) => update(segment.id, { phase: event.target.value as TrainingPhase })}
                      aria-label="단계 유형"
                    >
                      {PHASE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label>시간(분)</Label>
                    <Input
                      type="number"
                      min={0}
                      step={5}
                      value={segment.minutes ?? ''}
                      onChange={(event) =>
                        update(segment.id, { minutes: event.target.value === '' ? undefined : Number(event.target.value) })
                      }
                      aria-label="단계 시간(분)"
                    />
                  </div>
                  <div>
                    <Label>집중도</Label>
                    <Input
                      type="number"
                      min={1}
                      max={5}
                      value={segment.intensity ?? ''}
                      onChange={(event) =>
                        update(segment.id, { intensity: event.target.value === '' ? undefined : Number(event.target.value) })
                      }
                      aria-label="단계 집중도(1~5)"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(segment.id)}
                    className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                    aria-label="단계 삭제"
                  >
                    삭제
                  </button>
                </div>
                <div className="mt-3 space-y-2">
                  <DualInputTextarea
                    id={`segment-memo-${segment.id}`}
                    label="요약 메모"
                    rows={2}
                    placeholder="이 단계의 핵심 내용을 요약 (선택)"
                    value={segment.memo ?? ''}
                    onChange={(event) => update(segment.id, { memo: event.target.value })}
                    handwritingValue={segment.handwriting}
                    onHandwritingChange={(val) => update(segment.id, { handwriting: val })}
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => toggleBoard(segment.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        isBoardOpen || hasDrawing
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {isBoardOpen ? '🎨 그림 설명 닫기' : hasDrawing ? '🎨 훈련 그림 설명 (작성됨)' : '🎨 훈련 그림 설명'}
                    </button>
                  </div>
                </div>

                {isBoardOpen ? (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-white p-2 sm:p-3">
                    <TacticBoard
                      value={segment.boardVector ?? emptyBoard()}
                      onChange={(next) => update(segment.id, { boardVector: hasBoardContent(next) ? next : undefined })}
                    />
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      )}

      <p className={mismatch ? 'mt-2 text-xs font-medium text-amber-600' : 'mt-2 text-xs text-slate-500'}>
        단계 합계: {total}분
        {totalMinutes > 0 ? ` / 총 훈련 시간: ${totalMinutes}분` : ''}
        {mismatch ? ' — 총 훈련 시간과 다릅니다.' : ''}
      </p>
    </div>
  )
}
