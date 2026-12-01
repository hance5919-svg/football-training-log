import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { BoardVector, TacticNote } from '../db/types'
import { emptyBoard } from '../lib/board'
import { exportBoardImage } from '../lib/boardImage'
import { saveTacticNote } from '../lib/repo'
import { TacticNoteForm } from '../components/TacticNoteForm'
import { PageHeader } from '../components/ui'

export function TacticEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const numericId = id ? Number(id) : undefined
  const existing = useLiveQuery(async () => {
    if (!numericId) return undefined
    return db.tacticNotes.get(numericId)
  }, [numericId])
  const [board, setBoard] = useState<BoardVector>(() => emptyBoard())
  const boardRef = useRef<SVGSVGElement | null>(null)

  useEffect(() => {
    if (existing?.boardVector) {
      setBoard(existing.boardVector)
    }
  }, [existing?.boardVector])

  const save = async (note: Omit<TacticNote, 'id' | 'createdAt' | 'updatedAt'>) => {
    let boardImage: string | undefined
    let boardThumb: string | undefined
    if (boardRef.current) {
      const exported = await exportBoardImage(boardRef.current)
      boardImage = exported.image
      boardThumb = exported.thumb
    }
    await saveTacticNote(
      { ...note, boardVector: board, boardImage, boardThumb },
      numericId ? existing : undefined,
    )
    void navigate('/tactics')
  }

  const remove = async () => {
    if (!numericId || !window.confirm('정말 삭제하시겠습니까?')) return
    await db.tacticNotes.delete(numericId)
    void navigate('/tactics')
  }

  if (numericId && existing === undefined) {
    return <div className="py-10 text-center text-sm text-slate-500">전술 노트를 불러오는 중...</div>
  }

  return (
    <div>
      <PageHeader
        title={numericId ? '전술 노트 수정' : '새 전술 노트'}
        description="전술판에 직접 그리고 저해상도 이미지로 저장합니다."
        action={
          <button
            type="button"
            onClick={() => void navigate('/tactics')}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
          >
            목록으로
          </button>
        }
      />
      <TacticNoteForm
        existing={numericId ? existing : undefined}
        board={board}
        onBoardChange={setBoard}
        boardRef={boardRef}
        onSubmit={save}
        onDelete={numericId ? () => void remove() : undefined}
      />
    </div>
  )
}
