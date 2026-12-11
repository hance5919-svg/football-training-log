import type { BoardMode, BoardPlayer, BoardTeam, BoardVector } from '../db/types'
import { uid } from './utils'

export function emptyBoard(mode: BoardMode = 'full'): BoardVector {
  return {
    mode,
    players: [],
    strokes: [],
    arrows: [],
    texts: [],
  }
}

export function hasBoardContent(board?: BoardVector): boolean {
  if (!board) return false
  return (
    board.players.length > 0 ||
    board.strokes.length > 0 ||
    board.arrows.length > 0 ||
    board.texts.length > 0
  )
}

const FORMATIONS: Record<string, Array<[number, number, string]>> = {
  '4-4-2': [
    [0.06, 0.5, '1'],
    [0.2, 0.18, '2'],
    [0.18, 0.4, '4'],
    [0.18, 0.6, '5'],
    [0.2, 0.82, '3'],
    [0.42, 0.16, '7'],
    [0.4, 0.4, '6'],
    [0.4, 0.6, '8'],
    [0.42, 0.84, '11'],
    [0.66, 0.38, '9'],
    [0.66, 0.62, '10'],
  ],
  '4-3-3': [
    [0.06, 0.5, '1'],
    [0.2, 0.18, '2'],
    [0.18, 0.4, '4'],
    [0.18, 0.6, '5'],
    [0.2, 0.82, '3'],
    [0.42, 0.5, '6'],
    [0.5, 0.32, '8'],
    [0.5, 0.68, '10'],
    [0.72, 0.16, '7'],
    [0.74, 0.5, '9'],
    [0.72, 0.84, '11'],
  ],
  '4-2-3-1': [
    [0.06, 0.5, '1'],
    [0.2, 0.16, '2'],
    [0.18, 0.39, '4'],
    [0.18, 0.61, '5'],
    [0.2, 0.84, '3'],
    [0.37, 0.36, '6'],
    [0.37, 0.64, '8'],
    [0.56, 0.18, '7'],
    [0.58, 0.5, '10'],
    [0.56, 0.82, '11'],
    [0.75, 0.5, '9'],
  ],
  '3-5-2': [
    [0.06, 0.5, '1'],
    [0.2, 0.28, '2'],
    [0.18, 0.5, '4'],
    [0.2, 0.72, '3'],
    [0.42, 0.14, '7'],
    [0.4, 0.36, '6'],
    [0.4, 0.64, '8'],
    [0.42, 0.86, '11'],
    [0.6, 0.5, '10'],
    [0.74, 0.38, '9'],
    [0.74, 0.62, '19'],
  ],
  '3-4-3': [
    [0.06, 0.5, '1'],
    [0.2, 0.26, '2'],
    [0.18, 0.5, '4'],
    [0.2, 0.74, '3'],
    [0.44, 0.16, '7'],
    [0.42, 0.38, '6'],
    [0.42, 0.62, '8'],
    [0.44, 0.84, '11'],
    [0.7, 0.2, '10'],
    [0.74, 0.5, '9'],
    [0.7, 0.8, '14'],
  ],
  '5-3-2': [
    [0.06, 0.5, '1'],
    [0.22, 0.14, '2'],
    [0.18, 0.32, '4'],
    [0.16, 0.5, '5'],
    [0.18, 0.68, '6'],
    [0.22, 0.86, '3'],
    [0.44, 0.3, '8'],
    [0.42, 0.5, '14'],
    [0.44, 0.7, '10'],
    [0.72, 0.38, '9'],
    [0.72, 0.62, '11'],
  ],
  '4-1-4-1': [
    [0.06, 0.5, '1'],
    [0.2, 0.18, '2'],
    [0.18, 0.4, '4'],
    [0.18, 0.6, '5'],
    [0.2, 0.82, '3'],
    [0.34, 0.5, '6'],
    [0.52, 0.16, '7'],
    [0.5, 0.38, '8'],
    [0.5, 0.62, '10'],
    [0.52, 0.84, '11'],
    [0.74, 0.5, '9'],
  ],
  '4-4-1-1': [
    [0.06, 0.5, '1'],
    [0.2, 0.18, '2'],
    [0.18, 0.4, '4'],
    [0.18, 0.6, '5'],
    [0.2, 0.82, '3'],
    [0.42, 0.16, '7'],
    [0.4, 0.4, '6'],
    [0.4, 0.6, '8'],
    [0.42, 0.84, '11'],
    [0.58, 0.5, '10'],
    [0.75, 0.5, '9'],
  ],
  '4-1-2-1-2': [
    [0.06, 0.5, '1'],
    [0.2, 0.18, '2'],
    [0.18, 0.4, '4'],
    [0.18, 0.6, '5'],
    [0.2, 0.82, '3'],
    [0.33, 0.5, '6'],
    [0.46, 0.28, '8'],
    [0.46, 0.72, '7'],
    [0.58, 0.5, '10'],
    [0.74, 0.38, '9'],
    [0.74, 0.62, '11'],
  ],
}

export function formationPlayers(
  formation: keyof typeof FORMATIONS,
  team: BoardTeam = 'ours',
  oursColor = '#ff8a1c',
): BoardPlayer[] {
  const positions = FORMATIONS[formation] ?? []
  return positions.map(([x, y, number], index) => {
    const isOpponent = team === 'opponent'
    const px = isOpponent ? Number((1 - x).toFixed(3)) : x
    const py = isOpponent ? Number((1 - y).toFixed(3)) : y
    const color = isOpponent ? (index === 0 ? '#334155' : '#121214') : index === 0 ? '#121214' : oursColor
    return {
      id: uid('player'),
      number,
      x: px,
      y: py,
      color,
      team,
    }
  })
}

export const FORMATION_OPTIONS = Object.keys(FORMATIONS) as Array<keyof typeof FORMATIONS>

export function cloneBoard(board: BoardVector): BoardVector {
  return JSON.parse(JSON.stringify(board)) as BoardVector
}
