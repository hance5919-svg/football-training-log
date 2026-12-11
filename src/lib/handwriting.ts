export const HANDWRITING_W = 800
export const HANDWRITING_H = 300
export const HANDWRITING_COLORS = ['#121214', '#2563eb', '#dc2626', '#ffffff'] as const

/** Compact stroke tuple: [colorIndex, width, x0, y0, x1, y1, ...] */
export type CompactStroke = [number, number, ...number[]]

const PREFIX = 'v1:'

export function serializeHandwriting(strokes: CompactStroke[]): string | undefined {
  if (strokes.length === 0) return undefined
  return `${PREFIX}${JSON.stringify(strokes)}`
}

export type ParsedHandwriting =
  | { kind: 'vector'; strokes: CompactStroke[] }
  | { kind: 'image'; src: string }
  | null

export function parseHandwriting(raw?: string): ParsedHandwriting {
  if (!raw) return null
  if (raw.startsWith('data:image/')) {
    return { kind: 'image', src: raw }
  }
  if (raw.startsWith(PREFIX)) {
    try {
      const parsed = JSON.parse(raw.slice(PREFIX.length)) as unknown
      if (Array.isArray(parsed)) {
        return { kind: 'vector', strokes: parsed as CompactStroke[] }
      }
    } catch {
      return null
    }
  }
  return null
}

export function strokeToSvgPath(stroke: CompactStroke): string {
  const coords = stroke.slice(2)
  if (coords.length < 2) return ''
  if (coords.length === 2) {
    return `M ${coords[0]} ${coords[1]} L ${coords[0] + 0.1} ${coords[1] + 0.1}`
  }
  const parts: string[] = [`M ${coords[0]} ${coords[1]}`]
  for (let i = 2; i < coords.length; i += 2) {
    parts.push(`L ${coords[i]} ${coords[i + 1]}`)
  }
  return parts.join(' ')
}
