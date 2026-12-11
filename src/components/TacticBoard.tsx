import {
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  type TouchEvent as ReactTouchEvent,
} from 'react'
import type { BoardArrow, BoardPoint, BoardStroke, BoardText, BoardVector, BoardPlayer, BoardTeam } from '../db/types'
import { cloneBoard, formationPlayers, FORMATION_OPTIONS } from '../lib/board'
import { getStoredThemeId, getThemePalette } from '../lib/theme'
import { cx, removeById, uid, updateById } from '../lib/utils'

const SUPPORTS_POINTER = typeof window !== 'undefined' && 'PointerEvent' in window

type BoardTool = 'select' | 'pen' | 'highlighter' | 'pass' | 'run' | 'move' | 'player' | 'text' | 'eraser'

interface TacticBoardProps {
  value: BoardVector
  onChange: (next: BoardVector) => void
  svgRef?: Ref<SVGSVGElement>
  editable?: boolean
}

const TOOLS: Array<{ id: BoardTool; label: string }> = [
  { id: 'select', label: '선택' },
  { id: 'pen', label: '펜' },
  { id: 'highlighter', label: '형광펜' },
  { id: 'pass', label: '패스' },
  { id: 'run', label: '이동' },
  { id: 'move', label: '드리블' },
  { id: 'player', label: '선수' },
  { id: 'text', label: '텍스트' },
  { id: 'eraser', label: '지우개' },
]

function getDefaultAccent(): string {
  return getThemePalette(getStoredThemeId()).loud
}

const COLORS = ['#ff8a1c', '#121214', '#dc2626', '#2563eb', '#f59e0b']

const TEAM_COLORS: Record<BoardTeam, string> = {
  ours: '#ff8a1c',
  opponent: '#121214',
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function getClientPoint(svg: SVGSVGElement, clientX: number, clientY: number): BoardPoint {
  const rect = svg.getBoundingClientRect()
  // CSS로 크기를 제한하면(레터박스) 실제 렌더 영역이 달라지므로 이를 보정해 좌표를 계산한다.
  const scale = Math.min(rect.width / 960, rect.height / 640)
  const contentWidth = 960 * scale
  const contentHeight = 640 * scale
  const offsetX = (rect.width - contentWidth) / 2
  const offsetY = (rect.height - contentHeight) / 2
  return {
    x: clamp01((clientX - rect.left - offsetX) / contentWidth),
    y: clamp01((clientY - rect.top - offsetY) / contentHeight),
  }
}

function toPath(points: BoardPoint[]): string {
  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x * 960} ${point.y * 640}`)
    .join(' ')
}

function distance(a: BoardPoint, b: BoardPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function pointToSegmentDistance(point: BoardPoint, from: BoardPoint, to: BoardPoint): number {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const lengthSquared = dx * dx + dy * dy
  if (lengthSquared === 0) return distance(point, from)
  const t = Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared))
  return distance(point, { x: from.x + t * dx, y: from.y + t * dy })
}

function strokeDistance(point: BoardPoint, stroke: BoardStroke): number {
  let min = Number.POSITIVE_INFINITY
  for (let index = 0; index < stroke.points.length - 1; index += 1) {
    min = Math.min(min, pointToSegmentDistance(point, stroke.points[index], stroke.points[index + 1]))
  }
  return min
}

function arrowHead(from: BoardPoint, to: BoardPoint): string {
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  const size = 0.02
  const left = {
    x: to.x - size * Math.cos(angle - Math.PI / 6),
    y: to.y - size * Math.sin(angle - Math.PI / 6),
  }
  const right = {
    x: to.x - size * Math.cos(angle + Math.PI / 6),
    y: to.y - size * Math.sin(angle + Math.PI / 6),
  }
  return `${to.x * 960},${to.y * 640} ${left.x * 960},${left.y * 640} ${right.x * 960},${right.y * 640}`
}

function FieldLines({ mode }: { mode: BoardVector['mode'] }) {
  const stroke = '#94a3b8'
  const fill = 'none'
  const strokeWidth = 2
  if (mode === 'half') {
    return (
      <g stroke={stroke} fill={fill} strokeWidth={strokeWidth}>
        <rect x={24} y={24} width={912} height={592} rx={12} />
        <rect x={24} y={200} width={160} height={240} />
        <rect x={24} y={270} width={60} height={100} />
        <line x1={936} y1={24} x2={936} y2={616} />
        <circle cx={936} cy={320} r={70} />
      </g>
    )
  }
  return (
    <g stroke={stroke} fill={fill} strokeWidth={strokeWidth}>
      <rect x={24} y={24} width={912} height={592} rx={12} />
      <line x1={480} y1={24} x2={480} y2={616} />
      <circle cx={480} cy={320} r={70} />
      <rect x={24} y={200} width={140} height={240} />
      <rect x={24} y={270} width={60} height={100} />
      <rect x={796} y={200} width={140} height={240} />
      <rect x={876} y={270} width={60} height={100} />
    </g>
  )
}

export function TacticBoard({ value, onChange, svgRef, editable = true }: TacticBoardProps) {
  const localRef = useRef<SVGSVGElement | null>(null)
  const historyRef = useRef<BoardVector[]>([])
  const futureRef = useRef<BoardVector[]>([])
  const [tool, setTool] = useState<BoardTool>('pen')
  const [color, setColor] = useState(COLORS[0])
  const [width, setWidth] = useState(3)
  const [team, setTeam] = useState<BoardTeam>('ours')
  const [activeStroke, setActiveStroke] = useState<BoardStroke | null>(null)
  const [activeArrow, setActiveArrow] = useState<BoardArrow | null>(null)
  const [dragTarget, setDragTarget] = useState<{ type: 'player' | 'text'; id: string } | null>(null)

  const setRefs = (node: SVGSVGElement | null) => {
    localRef.current = node
    if (!svgRef) return
    if (typeof svgRef === 'function') svgRef(node)
    else (svgRef as { current: SVGSVGElement | null }).current = node
  }

  const commitChange = (next: BoardVector) => {
    historyRef.current = [...historyRef.current, cloneBoard(value)]
    futureRef.current = []
    onChange(next)
  }

  const applyChange = (next: BoardVector) => {
    onChange(next)
  }

  const undo = () => {
    const previous = historyRef.current.pop()
    if (!previous) return
    futureRef.current = [...futureRef.current, cloneBoard(value)]
    onChange(previous)
  }

  const redo = () => {
    const next = futureRef.current.pop()
    if (!next) return
    historyRef.current = [...historyRef.current, cloneBoard(value)]
    onChange(next)
  }

  const clearAll = () => {
    if (!window.confirm('전술판을 모두 지우시겠습니까?')) return
    commitChange({ ...value, players: [], strokes: [], arrows: [], texts: [] })
  }

  const addPlayer = (point: BoardPoint) => {
    const sameTeamCount = value.players.filter((item) => (item.team ?? 'ours') === team).length
    const player: BoardPlayer = {
      id: uid('player'),
      number: String(sameTeamCount + 1),
      x: point.x,
      y: point.y,
      color: team === 'ours' ? getDefaultAccent() : TEAM_COLORS.opponent,
      team,
    }
    commitChange({ ...value, players: [...value.players, player] })
  }

  const applyFormation = (formation: (typeof FORMATION_OPTIONS)[number]) => {
    const preset = formationPlayers(formation, team, getDefaultAccent())
    const otherTeam = value.players.filter((item) => (item.team ?? 'ours') !== team)
    commitChange({ ...value, players: [...preset, ...otherTeam] })
  }

  const addText = (point: BoardPoint) => {
    const text = window.prompt('표시할 텍스트를 입력하세요.')
    if (!text) return
    const item: BoardText = { id: uid('text'), text, x: point.x, y: point.y, color, size: 16 }
    commitChange({ ...value, texts: [...value.texts, item] })
  }

  const eraseAt = (point: BoardPoint) => {
    const threshold = 0.03
    const player = value.players.find((item) => distance(point, item) < threshold)
    if (player) {
      commitChange({ ...value, players: removeById(value.players, player.id) })
      return
    }
    const text = value.texts.find((item) => distance(point, item) < 0.03)
    if (text) {
      commitChange({ ...value, texts: removeById(value.texts, text.id) })
      return
    }
    const arrow = value.arrows.find((item) => pointToSegmentDistance(point, item.from, item.to) < threshold)
    if (arrow) {
      commitChange({ ...value, arrows: removeById(value.arrows, arrow.id) })
      return
    }
    const stroke = value.strokes.find((item) => strokeDistance(point, item) < threshold)
    if (stroke) {
      commitChange({ ...value, strokes: removeById(value.strokes, stroke.id) })
    }
  }

  const startAt = (point: BoardPoint, capture?: () => void) => {
    if (!editable) return
    if (tool === 'select') return
    if (tool === 'player') {
      addPlayer(point)
      return
    }
    if (tool === 'text') {
      addText(point)
      return
    }
    if (tool === 'eraser') {
      eraseAt(point)
      return
    }
    if (tool === 'pen' || tool === 'highlighter') {
      const stroke: BoardStroke = {
        id: uid('stroke'),
        kind: tool,
        color,
        width: tool === 'highlighter' ? width * 4 : width,
        points: [point],
      }
      commitChange({ ...value, strokes: [...value.strokes, stroke] })
      setActiveStroke(stroke)
      capture?.()
      return
    }
    if (tool === 'pass' || tool === 'run' || tool === 'move') {
      const arrow: BoardArrow = {
        id: uid('arrow'),
        kind: tool,
        color,
        width,
        from: point,
        to: point,
      }
      commitChange({ ...value, arrows: [...value.arrows, arrow] })
      setActiveArrow(arrow)
      capture?.()
    }
  }

  const moveAt = (point: BoardPoint) => {
    if (!editable) return
    if (activeStroke) {
      applyChange({
        ...value,
        strokes: updateById(value.strokes, activeStroke.id, (stroke) => {
          const last = stroke.points[stroke.points.length - 1]
          if (last && distance(last, point) < 0.004) return stroke
          return { ...stroke, points: [...stroke.points, point] }
        }),
      })
      return
    }
    if (activeArrow) {
      applyChange({
        ...value,
        arrows: updateById(value.arrows, activeArrow.id, (arrow) => ({ ...arrow, to: point })),
      })
      return
    }
    if (dragTarget) {
      if (dragTarget.type === 'player') {
        applyChange({
          ...value,
          players: updateById(value.players, dragTarget.id, (player) => ({ ...player, ...point })),
        })
      } else {
        applyChange({
          ...value,
          texts: updateById(value.texts, dragTarget.id, (text) => ({ ...text, ...point })),
        })
      }
    }
  }

  const endInteraction = () => {
    setActiveStroke(null)
    setActiveArrow(null)
    setDragTarget(null)
  }

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    const svg = event.currentTarget
    startAt(getClientPoint(svg, event.clientX, event.clientY), () => svg.setPointerCapture?.(event.pointerId))
  }

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    moveAt(getClientPoint(event.currentTarget, event.clientX, event.clientY))
  }

  const handleTouchStart = (event: ReactTouchEvent<SVGSVGElement>) => {
    if (SUPPORTS_POINTER || !editable) return
    const touch = event.touches[0]
    if (!touch) return
    event.preventDefault()
    startAt(getClientPoint(event.currentTarget, touch.clientX, touch.clientY))
  }

  const handleTouchMove = (event: ReactTouchEvent<SVGSVGElement>) => {
    if (SUPPORTS_POINTER || !editable) return
    const touch = event.touches[0]
    if (!touch) return
    event.preventDefault()
    moveAt(getClientPoint(event.currentTarget, touch.clientX, touch.clientY))
  }

  const handleMouseDown = (event: ReactMouseEvent<SVGSVGElement>) => {
    if (SUPPORTS_POINTER) return
    startAt(getClientPoint(event.currentTarget, event.clientX, event.clientY))
  }

  const handleMouseMove = (event: ReactMouseEvent<SVGSVGElement>) => {
    if (SUPPORTS_POINTER) return
    moveAt(getClientPoint(event.currentTarget, event.clientX, event.clientY))
  }

  return (
    <div className="flex flex-col gap-3">
      {editable ? (
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 sm:p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {TOOLS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTool(item.id)}
                  className={cx(
                    'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm',
                    tool === item.id
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                      : 'border-slate-300 bg-white text-slate-700',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button type="button" onClick={undo} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:text-sm">
                실행 취소
              </button>
              <button type="button" onClick={redo} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:text-sm">
                다시 실행
              </button>
              <button type="button" onClick={clearAll} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs sm:text-sm">
                전체 지우기
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200 pt-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">색상</span>
              <div className="flex gap-1.5">
                {COLORS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-label={`색상 ${item}`}
                    onClick={() => setColor(item)}
                    className={cx('h-6 w-6 rounded-full border', color === item ? 'border-slate-900 ring-2 ring-slate-400' : 'border-slate-300')}
                    style={{ backgroundColor: item }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">선 굵기</span>
              <input
                type="range"
                min={1}
                max={8}
                value={width}
                onChange={(event) => setWidth(Number(event.target.value))}
                className="w-24"
              />
            </div>

            {tool === 'player' ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">팀</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setTeam('ours')}
                    className={cx(
                      'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                      team === 'ours'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-300 bg-white text-slate-700',
                    )}
                  >
                    우리팀 (←)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTeam('opponent')}
                    className={cx(
                      'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                      team === 'opponent'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-slate-300 bg-white text-slate-700',
                    )}
                  >
                    상대팀 (→)
                  </button>
                </div>
                <span className="text-xs text-slate-500">포메이션</span>
                <div className="flex flex-wrap gap-1">
                  {FORMATION_OPTIONS.map((formation) => (
                    <button
                      key={formation}
                      type="button"
                      onClick={() => applyFormation(formation)}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 transition-colors hover:bg-slate-100"
                    >
                      {formation}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="w-full min-w-0">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <svg
            ref={setRefs}
            viewBox="0 0 960 640"
            preserveAspectRatio="xMidYMid meet"
            className="mx-auto block h-auto max-h-[72vh] w-full touch-none select-none"
            onPointerDown={SUPPORTS_POINTER ? handlePointerDown : undefined}
            onPointerMove={SUPPORTS_POINTER ? handlePointerMove : undefined}
            onPointerUp={SUPPORTS_POINTER ? endInteraction : undefined}
            onPointerLeave={SUPPORTS_POINTER ? endInteraction : undefined}
            onTouchStart={!SUPPORTS_POINTER ? handleTouchStart : undefined}
            onTouchMove={!SUPPORTS_POINTER ? handleTouchMove : undefined}
            onTouchEnd={!SUPPORTS_POINTER ? endInteraction : undefined}
            onTouchCancel={!SUPPORTS_POINTER ? endInteraction : undefined}
            onMouseDown={!SUPPORTS_POINTER ? handleMouseDown : undefined}
            onMouseMove={!SUPPORTS_POINTER ? handleMouseMove : undefined}
            onMouseUp={!SUPPORTS_POINTER ? endInteraction : undefined}
            onMouseLeave={!SUPPORTS_POINTER ? endInteraction : undefined}
          >
            <rect width={960} height={640} fill="#ffffff" />
            <rect x={12} y={12} width={936} height={616} rx={16} fill="#ecfdf5" />
            <FieldLines mode={value.mode} />

            {value.strokes.map((stroke) => (
              <path
                key={stroke.id}
                d={toPath(stroke.points)}
                fill="none"
                stroke={stroke.color}
                strokeWidth={stroke.width}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={stroke.kind === 'highlighter' ? 0.4 : 1}
              />
            ))}

            {value.arrows.map((arrow) => (
              <g key={arrow.id} stroke={arrow.color} strokeWidth={arrow.width} fill="none">
                <line
                  x1={arrow.from.x * 960}
                  y1={arrow.from.y * 640}
                  x2={arrow.to.x * 960}
                  y2={arrow.to.y * 640}
                  strokeDasharray={arrow.kind === 'pass' ? '8 6' : arrow.kind === 'move' ? '2 6' : undefined}
                />
                <polygon points={arrowHead(arrow.from, arrow.to)} fill={arrow.color} stroke="none" />
              </g>
            ))}

            {value.players.map((player) => (
              <g
                key={player.id}
                onPointerDown={
                  SUPPORTS_POINTER
                    ? (event) => {
                        if (!editable) return
                        event.stopPropagation()
                        commitChange(value)
                        setDragTarget({ type: 'player', id: player.id })
                        event.currentTarget.setPointerCapture?.(event.pointerId)
                      }
                    : undefined
                }
                onTouchStart={
                  !SUPPORTS_POINTER
                    ? (event) => {
                        if (!editable) return
                        event.stopPropagation()
                        event.preventDefault()
                        commitChange(value)
                        setDragTarget({ type: 'player', id: player.id })
                      }
                    : undefined
                }
                onMouseDown={
                  !SUPPORTS_POINTER
                    ? (event) => {
                        if (!editable) return
                        event.stopPropagation()
                        commitChange(value)
                        setDragTarget({ type: 'player', id: player.id })
                      }
                    : undefined
                }
                style={{ cursor: editable ? 'grab' : 'default' }}
              >
                <circle cx={player.x * 960} cy={player.y * 640} r={18} fill={player.team === 'opponent' ? TEAM_COLORS.opponent : player.color} />
                <text
                  x={player.x * 960}
                  y={player.y * 640 + 5}
                  textAnchor="middle"
                  fontSize={14}
                  fill="#ffffff"
                  pointerEvents="none"
                >
                  {player.number ?? ''}
                </text>
              </g>
            ))}

            {value.texts.map((item) => (
              <text
                key={item.id}
                x={item.x * 960}
                y={item.y * 640}
                fill={item.color}
                fontSize={item.size}
                onPointerDown={
                  SUPPORTS_POINTER
                    ? (event) => {
                        if (!editable) return
                        event.stopPropagation()
                        commitChange(value)
                        setDragTarget({ type: 'text', id: item.id })
                        event.currentTarget.setPointerCapture?.(event.pointerId)
                      }
                    : undefined
                }
                onTouchStart={
                  !SUPPORTS_POINTER
                    ? (event) => {
                        if (!editable) return
                        event.stopPropagation()
                        event.preventDefault()
                        commitChange(value)
                        setDragTarget({ type: 'text', id: item.id })
                      }
                    : undefined
                }
                onMouseDown={
                  !SUPPORTS_POINTER
                    ? (event) => {
                        if (!editable) return
                        event.stopPropagation()
                        commitChange(value)
                        setDragTarget({ type: 'text', id: item.id })
                      }
                    : undefined
                }
                style={{ cursor: editable ? 'grab' : 'default' }}
              >
                {item.text}
              </text>
            ))}
          </svg>
        </div>
      </div>
    </div>
  )
}
