import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type TextareaHTMLAttributes,
  type TouchEvent as ReactTouchEvent,
} from 'react'
import { Label, Textarea } from './ui'

const SUPPORTS_POINTER = typeof window !== 'undefined' && 'PointerEvent' in window
const CANVAS_W = 800
const CANVAS_H = 300
const PEN_COLORS = ['#121214', '#2563eb', '#dc2626']

interface DualInputTextareaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  id: string
  label: string
  hint?: string
  handwritingValue?: string
  onHandwritingChange: (dataUrl: string | undefined) => void
}

function drawRuledBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  ctx.strokeStyle = '#e7e5e2'
  ctx.lineWidth = 1
  for (let y = 50; y < CANVAS_H; y += 50) {
    ctx.beginPath()
    ctx.moveTo(16, y)
    ctx.lineTo(CANVAS_W - 16, y)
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
  const [penColor, setPenColor] = useState(PEN_COLORS[0])
  const [penSize, setPenSize] = useState(3)
  const [isEraser, setIsEraser] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const historyRef = useRef<string[]>([])

  useEffect(() => {
    if (mode !== 'handwriting') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    drawRuledBackground(ctx)
    if (handwritingValue) {
      const img = new Image()
      img.onload = () => {
        drawRuledBackground(ctx)
        ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H)
      }
      img.src = handwritingValue
    }
  }, [mode, handwritingValue])

  const getCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H,
    }
  }

  const pushHistory = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    historyRef.current = [...historyRef.current.slice(-14), canvas.toDataURL('image/png')]
  }

  const startStroke = (x: number, y: number) => {
    pushHistory()
    drawingRef.current = true
    lastPointRef.current = { x, y }
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.beginPath()
    ctx.arc(x, y, (isEraser ? penSize * 3 : penSize) / 2, 0, Math.PI * 2)
    ctx.fillStyle = isEraser ? '#ffffff' : penColor
    ctx.fill()
  }

  const moveStroke = (x: number, y: number) => {
    if (!drawingRef.current || !lastPointRef.current) return
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.beginPath()
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y)
    ctx.lineTo(x, y)
    ctx.strokeStyle = isEraser ? '#ffffff' : penColor
    ctx.lineWidth = isEraser ? penSize * 4 : penSize
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
    lastPointRef.current = { x, y }
  }

  const endStroke = () => {
    if (!drawingRef.current) return
    drawingRef.current = false
    lastPointRef.current = null
    const canvas = canvasRef.current
    if (canvas) {
      onHandwritingChange(canvas.toDataURL('image/png'))
    }
  }

  const handleUndo = () => {
    const prev = historyRef.current.pop()
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    if (!prev) {
      drawRuledBackground(ctx)
      onHandwritingChange(undefined)
      return
    }
    const img = new Image()
    img.onload = () => {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)
      ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H)
      onHandwritingChange(prev)
    }
    img.src = prev
  }

  const handleClear = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    pushHistory()
    drawRuledBackground(ctx)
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
          {handwritingValue ? (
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
              <img src={handwritingValue} alt={`${label} 필기 메모`} className="max-h-36 w-full rounded object-contain" />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-1 rounded-xl border border-slate-300 bg-slate-50 p-2">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {PEN_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`펜 색상 ${c}`}
                  onClick={() => {
                    setPenColor(c)
                    setIsEraser(false)
                  }}
                  className={`h-6 w-6 rounded-full border ${
                    !isEraser && penColor === c ? 'border-slate-900 ring-2 ring-slate-400' : 'border-slate-300'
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
            width={CANVAS_W}
            height={CANVAS_H}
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
