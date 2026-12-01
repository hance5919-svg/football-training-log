import type { BoardMode, BoardPlayer, BoardVector } from '../db/types'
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
}

export function formationPlayers(formation: keyof typeof FORMATIONS): BoardPlayer[] {
  const positions = FORMATIONS[formation] ?? []
  return positions.map(([x, y, number], index) => ({
    id: uid('player'),
    number,
    x,
    y,
    color: index === 0 ? '#121214' : '#ff8a1c',
    team: 'ours' as const,
  }))
}

export const FORMATION_OPTIONS = Object.keys(FORMATIONS) as Array<keyof typeof FORMATIONS>

export function cloneBoard(board: BoardVector): BoardVector {
  return JSON.parse(JSON.stringify(board)) as BoardVector
}
