import { useState } from 'react'
import type { MatchScene, MatchSceneCategory, MatchSceneResult } from '../db/types'
import { emptyBoard, hasBoardContent } from '../lib/board'
import { cx, removeById, uid, updateById } from '../lib/utils'
import { TacticBoard } from './TacticBoard'
import { Button, Input, Label, Select } from './ui'

const CATEGORY_OPTIONS: Array<{ value: MatchSceneCategory; label: string }> = [
  { value: 'attack', label: '공격' },
  { value: 'defense', label: '수비' },
  { value: 'transition', label: '전환' },
  { value: 'setpiece', label: '세트피스' },
]

const ACTION_TAGS = ['패스', '드리블', '슈팅', '태클', '인터셉트', '크로스', '헤딩']

interface MatchScenesEditorProps {
  value: MatchScene[]
  onChange: (next: MatchScene[]) => void
}

export function MatchScenesEditor({ value, onChange }: MatchScenesEditorProps) {
  const [openBoards, setOpenBoards] = useState<Record<string, boolean>>({})

  const addScene = () => {
    onChange([...value, { id: uid('scene'), half: 'first', category: 'attack', actions: [] }])
  }

  const update = (id: string, patch: Partial<MatchScene>) => {
    onChange(updateById(value, id, (item) => ({ ...item, ...patch })))
  }

  const toggleAction = (scene: MatchScene, action: string) => {
    const actions = scene.actions.includes(action)
      ? scene.actions.filter((item) => item !== action)
      : [...scene.actions, action]
    update(scene.id, { actions })
  }

  const remove = (id: string) => {
    onChange(removeById(value, id))
  }

  const toggleBoard = (id: string) => {
    setOpenBoards((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-700">장면별 기록</p>
        <Button type="button" size="sm" variant="secondary" onClick={addScene}>
          장면 추가
        </Button>
      </div>

      {value.length === 0 ? (
        <p className="text-xs text-slate-500">
          주요 장면을 추가해 전반·후반, 상황, 액션, 결과별로 복기하고 필요 시 전술판에 그림을 함께 남길 수 있습니다.
        </p>
      ) : (
        <div className="space-y-3">
          {value.map((scene) => {
            const hasDrawing = hasBoardContent(scene.boardVector)
            const isBoardOpen = openBoards[scene.id] ?? hasDrawing
            return (
              <div key={scene.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="grid gap-2 sm:grid-cols-[90px_80px_1fr_110px_auto] sm:items-end">
                  <div>
                    <Label>구분</Label>
                    <Select
                      value={scene.half}
                      onChange={(event) => update(scene.id, { half: event.target.value as MatchScene['half'] })}
                      aria-label="전반/후반"
                    >
                      <option value="first">전반</option>
                      <option value="second">후반</option>
                    </Select>
                  </div>
                  <div>
                    <Label>분</Label>
                    <Input
                      type="number"
                      min={1}
                      max={130}
                      value={scene.minute ?? ''}
                      onChange={(event) =>
                        update(scene.id, { minute: event.target.value === '' ? undefined : Number(event.target.value) })
                      }
                      aria-label="장면 시간(분)"
                    />
                  </div>
                  <div>
                    <Label>상황</Label>
                    <Select
                      value={scene.category}
                      onChange={(event) => update(scene.id, { category: event.target.value as MatchSceneCategory })}
                      aria-label="장면 상황"
                    >
                      {CATEGORY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label>결과</Label>
                    <Select
                      value={scene.result ?? ''}
                      onChange={(event) =>
                        update(scene.id, { result: (event.target.value || undefined) as MatchSceneResult | undefined })
                      }
                      aria-label="장면 결과"
                    >
                      <option value="">선택</option>
                      <option value="success">성공</option>
                      <option value="fail">실패</option>
                    </Select>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(scene.id)}
                    className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                    aria-label="장면 삭제"
                  >
                    삭제
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1">
                  {ACTION_TAGS.map((action) => {
                    const active = scene.actions.includes(action)
                    return (
                      <button
                        key={action}
                        type="button"
                        onClick={() => toggleAction(scene, action)}
                        className={cx(
                          'rounded-full border px-2.5 py-1 text-xs transition-colors',
                          active
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                            : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100',
                        )}
                      >
                        {action}
                      </button>
                    )
                  })}
                </div>

                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <Input
                      placeholder="장면 메모"
                      value={scene.memo ?? ''}
                      onChange={(event) => update(scene.id, { memo: event.target.value })}
                      aria-label="장면 메모"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleBoard(scene.id)}
                    className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      isBoardOpen || hasDrawing
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isBoardOpen ? '🎨 전술판 닫기' : hasDrawing ? '🎨 전술판 (작성됨)' : '🎨 전술판'}
                  </button>
                </div>

                {isBoardOpen ? (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-white p-2 sm:p-3">
                    <TacticBoard
                      value={scene.boardVector ?? emptyBoard()}
                      onChange={(next) => update(scene.id, { boardVector: hasBoardContent(next) ? next : undefined })}
                    />
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
