import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type TextareaHTMLAttributes,
  type TouchEvent as ReactTouchEvent,
} from 'react'
import {
  HANDWRITING_COLORS,
  HANDWRITING_H,
  HANDWRITING_W,
  parseHandwriting,
  serializeHandwriting,
  strokeToSvgPath,
  type CompactStroke,
} from '../lib/handwriting'
import { Label, Textarea } from './ui'

const SUPPORTS_POINTER = typeof window !== 'undefined' && 'PointerEvent' in window
const PEN_COLORS = HANDWRITING_COLORS.slice(0, 3)

interface DualInputTextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  id: string
  label: string
  hint?: string
  handwritingValue?: string
  onHandwritingChange: (dataUrl: string | undefined) => void
}

function drawRuledBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, HANDWRITING_W, HANDWRITING_H)
  ctx.strokeStyle = '#e7e5e2'
  ctx.lineWidth = 1
  for (let y = 50; y < HANDWRITING_H; y += 50) {
    ctx.beginPath()
    ctx.moveTo(16, y)
    ctx.lineTo(HANDWRITING_W - 16, y)
    ctx.stroke()
  }
}

function drawVectorStrokes(ctx: CanvasRenderingContext2D, strokes: CompactStroke[]) {
  for (const stroke of strokes) {
    const color = HANDWRITING_COLORS[stroke[0]] ?? HANDWRITING_COLORS[0]
    const width = stroke[1] || 3
    if (stroke.length < 4) continue
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (stroke.length === 4) {
      ctx.beginPath()
      ctx.arc(stroke[2], stroke[3], width / 2, 0, Math.PI * 2)
      ctx.fill()
      continue
    }
    ctx.beginPath()
    ctx.moveTo(stroke[2], stroke[3])
    for (let i = 4; i < stroke.length; i += 2) {
      ctx.lineTo(stroke[i], stroke[i + 1])
    }
    ctx.stroke()
  }
}

export function DualInputTextarea({
  id,
  label,
  hint,
  handwritingValue,
  onHandwritingChange,
  ...textareaProps
}: DualInputTextareaProps) {
  const [mode, setMode] = useState<'typing' | 'handwriting'>('typing')
  const [colorIdx, setColorIdx] = useState(0)
  const [penSize, setPenSize] = useState(3)
  const [isEraser, setIsEraser] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const strokesRef = useRef<CompactStroke[]>([])
  const activeStrokeRef = useRef<CompactStroke | null>(null)

  const parsed = useMemo(() => parseHandwriting(handwritingValue), [handwritingValue])

  useEffect(() => {
    if (mode !== 'handwriting') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    drawRuledBackground(ctx)
    if (parsed?.kind === 'vector') {
      strokesRef.current = parsed.strokes.map((s) => [...s] as CompactStroke)
      drawVectorStrokes(ctx, strokesRef.current)
    } else if (parsed?.kind === 'image') {
      strokesRef.current = []
      const img = new Image()
      img.onload = () => {
        drawRuledBackground(ctx)
        ctx.drawImage(img, 0, 0, HANDWRITING_W, HANDWRITING_H)
      }
      img.src = parsed.src
    } else {
      strokesRef.current = []
    }
  }, [mode, parsed])

  const getCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: Math.round(((clientX - rect.left) / rect.width) * HANDWRITING_W),
      y: Math.round(((clientY - rect.top) / rect.height) * HANDWRITING_H),
    }
  }

  const startStroke = (x: number, y: number) => {
    drawingRef.current = true
    const strokeColorIdx = isEraser ? 3 : colorIdx
    const strokeWidth = isEraser ? penSize * 4 : penSize
    const stroke: CompactStroke = [strokeColorIdx, strokeWidth, x, y]
    activeStrokeRef.current = stroke
    strokesRef.current = [...strokesRef.current, stroke]

    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.beginPath()
    ctx.arc(x, y, strokeWidth / 2, 0, Math.PI * 2)
    ctx.fillStyle = HANDWRITING_COLORS[strokeColorIdx] ?? '#121214'
    ctx.fill()
  }

  const moveStroke = (x: number, y: number) => {
    const active = activeStrokeRef.current
    if (!drawingRef.current || !active) return
    const lastX = active[active.length - 2]
    const lastY = active[active.length - 1]
    if (Math.hypot(x - lastX, y - lastY) < 2.5) return

    active.push(x, y)
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.beginPath()
    ctx.moveTo(lastX, lastY)
    ctx.lineTo(x, y)
    ctx.strokeStyle = HANDWRITING_COLORS[active[0]] ?? '#121214'
    ctx.lineWidth = active[1]
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
  }

  const endStroke = () => {
    if (!drawingRef.current) return
    drawingRef.current = false
    activeStrokeRef.current = null
    onHandwritingChange(serializeHandwriting(strokesRef.current))
  }

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return
    strokesRef.current = strokesRef.current.slice(0, -1)
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      drawRuledBackground(ctx)
      drawVectorStrokes(ctx, strokesRef.current)
    }
    onHandwritingChange(serializeHandwriting(strokesRef.current))
  }

  const handleClear = () => {
    strokesRef.current = []
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      drawRuledBackground(ctx)
    }
    onHandwritingChange(undefined)
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label htmlFor={id}>{label}</Label>
          {hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
        </div>
        <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('typing')}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'typing' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            ⌨️ 타이핑
          </button>
          <button
            type="button"
            onClick={() => setMode('handwriting')}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              mode === 'handwriting' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600'
            }`}
          >
            ✏️ 필기{handwritingValue ? ' •' : ''}
          </button>
        </div>
      </div>

      {mode === 'typing' ? (
        <div>
          <Textarea id={id} {...textareaProps} />
          {parsed ? (
            <div className="mt-2 rounded-lg border border-slate-200 bg-white p-2">
              <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                <span>저장된 필기 메모</span>
                <button
                  type="button"
                  onClick={() => setMode('handwriting')}
                  className="font-medium text-emerald-700 hover:underline"
                >
                  필기 편집
                </button>
              </div>
              {parsed.kind === 'vector' ? (
                <svg
                  viewBox={`0 0 ${HANDWRITING_W} ${HANDWRITING_H}`}
                  className="max-h-36 w-full rounded border border-slate-100 bg-white"
                >
                  {parsed.strokes.map((stroke, idx) => (
                    <path
                      key={idx}
                      d={strokeToSvgPath(stroke)}
                      fill="none"
                      stroke={HANDWRITING_COLORS[stroke[0]] ?? '#121214'}
                      strokeWidth={stroke[1] || 3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                </svg>
              ) : (
                <img src={parsed.src} alt={`${label} 필기 메모`} className="max-h-36 w-full rounded object-contain" />
              )}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-1 rounded-xl border border-slate-300 bg-slate-50 p-2">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {PEN_COLORS.map((c, idx) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`펜 색상 ${c}`}
                  onClick={() => {
                    setColorIdx(idx)
                    setIsEraser(false)
                  }}
                  className={`h-6 w-6 rounded-full border ${
                    !isEraser && colorIdx === idx ? 'border-slate-900 ring-2 ring-slate-400' : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <button
                type="button"
                onClick={() => setIsEraser((v) => !v)}
                className={`rounded-md border px-2 py-1 text-xs ${
                  isEraser ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                지우개
              </button>
              <select
                value={penSize}
                onChange={(e) => setPenSize(Number(e.target.value))}
                aria-label="펜 굵기"
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
              >
                <option value={2}>얇게</option>
                <option value={3}>보통</option>
                <option value={6}>굵게</option>
              </select>
            </div>
            <div className="flex gap-1">
              <button type="button" onClick={handleUndo} className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700">
                실행 취소
              </button>
              <button type="button" onClick={handleClear} className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700">
                지우기
              </button>
            </div>
          </div>
          <canvas
            ref={canvasRef}
            width={HANDWRITING_W}
            height={HANDWRITING_H}
            className="w-full touch-none rounded-lg border border-slate-200 bg-white"
            onPointerDown={
              SUPPORTS_POINTER
                ? (e: ReactPointerEvent<HTMLCanvasElement>) => {
                    e.currentTarget.setPointerCapture?.(e.pointerId)
                    const p = getCoords(e.clientX, e.clientY)
                    startStroke(p.x, p.y)
                  }
                : undefined
            }
            onPointerMove={
              SUPPORTS_POINTER
                ? (e: ReactPointerEvent<HTMLCanvasElement>) => {
                    const p = getCoords(e.clientX, e.clientY)
                    moveStroke(p.x, p.y)
                  }
                : undefined
            }
            onPointerUp={SUPPORTS_POINTER ? endStroke : undefined}
            onPointerLeave={SUPPORTS_POINTER ? endStroke : undefined}
            onTouchStart={
              !SUPPORTS_POINTER
                ? (e: ReactTouchEvent<HTMLCanvasElement>) => {
                    const t = e.touches[0]
                    if (!t) return
                    e.preventDefault()
                    const p = getCoords(t.clientX, t.clientY)
                    startStroke(p.x, p.y)
                  }
                : undefined
            }
            onTouchMove={
              !SUPPORTS_POINTER
                ? (e: ReactTouchEvent<HTMLCanvasElement>) => {
                    const t = e.touches[0]
                    if (!t) return
                    e.preventDefault()
                    const p = getCoords(t.clientX, t.clientY)
                    moveStroke(p.x, p.y)
                  }
                : undefined
            }
            onTouchEnd={!SUPPORTS_POINTER ? endStroke : undefined}
            onTouchCancel={!SUPPORTS_POINTER ? endStroke : undefined}
            onMouseDown={
              !SUPPORTS_POINTER
                ? (e: ReactMouseEvent<HTMLCanvasElement>) => {
                    const p = getCoords(e.clientX, e.clientY)
                    startStroke(p.x, p.y)
                  }
                : undefined
            }
            onMouseMove={
              !SUPPORTS_POINTER
                ? (e: ReactMouseEvent<HTMLCanvasElement>) => {
                    const p = getCoords(e.clientX, e.clientY)
                    moveStroke(p.x, p.y)
                  }
                : undefined
            }
            onMouseUp={!SUPPORTS_POINTER ? endStroke : undefined}
            onMouseLeave={!SUPPORTS_POINTER ? endStroke : undefined}
          />
        </div>
      )}
    </div>
  )
}
