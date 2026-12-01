import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { LogEntry } from '../db/types'
import { saveLog } from '../lib/repo'
import { LogForm } from '../components/LogForm'
import { PageHeader } from '../components/ui'

export function LogEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const numericId = id ? Number(id) : undefined
  const existing = useLiveQuery(async () => {
    if (!numericId) return undefined
    return db.logs.get(numericId)
  }, [numericId])

  const save = async (entry: Omit<LogEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
    await saveLog(entry, numericId ? existing : undefined)
    void navigate('/logs')
  }

  const remove = async () => {
    if (!numericId || !window.confirm('정말 삭제하시겠습니까?')) return
    await db.logs.delete(numericId)
    void navigate('/logs')
  }

  if (numericId && existing === undefined) {
    return <div className="py-10 text-center text-sm text-slate-500">기록을 불러오는 중...</div>
  }

  return (
    <div>
      <PageHeader
        title={numericId ? '기록 수정' : '새 기록 작성'}
        description="기본 기록만 입력해도 저장할 수 있습니다."
        action={
          <button
            type="button"
            onClick={() => void navigate('/logs')}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
          >
            목록으로
          </button>
        }
      />
      <LogForm existing={numericId ? existing : undefined} onSubmit={save} onDelete={numericId ? () => void remove() : undefined} />
    </div>
  )
}
