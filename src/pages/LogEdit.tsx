import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { LogEntry } from '../db/types'
import { saveLog } from '../lib/repo'
import { LogForm } from '../components/LogForm'
import { PageHeader } from '../components/ui'

interface LogEditPageProps {
  fixedKind?: 'training' | 'match'
}

export function LogEditPage({ fixedKind }: LogEditPageProps) {
  const { id } = useParams()
  const navigate = useNavigate()
  const numericId = id ? Number(id) : undefined
  const existing = useLiveQuery(async () => {
    if (!numericId) return undefined
    return db.logs.get(numericId)
  }, [numericId])

  const effectiveKind = existing?.kind ?? fixedKind
  const listPath = effectiveKind === 'match' ? '/matches' : effectiveKind === 'training' ? '/training' : '/logs'

  const save = async (
    entry: Omit<LogEntry, 'id' | 'createdAt' | 'updatedAt'>,
    options?: { openTacticAfterSave?: boolean },
  ) => {
    const savedId = await saveLog(entry, numericId ? existing : undefined)
    if (options?.openTacticAfterSave) {
      void navigate(`/tactics/new?entryId=${savedId}`)
      return
    }
    void navigate(entry.kind === 'match' ? '/matches' : '/training')
  }

  const remove = async () => {
    if (!numericId || !window.confirm('정말 삭제하시겠습니까?')) return
    await db.logs.delete(numericId)
    void navigate(listPath)
  }

  if (numericId && existing === undefined) {
    return <div className="py-10 text-center text-sm text-slate-500">기록을 불러오는 중...</div>
  }

  const title = numericId
    ? effectiveKind === 'match'
      ? '경기 기록 수정'
      : effectiveKind === 'training'
        ? '훈련 기록 수정'
        : '기록 수정'
    : effectiveKind === 'match'
      ? '새 경기 기록 작성'
      : effectiveKind === 'training'
        ? '새 훈련 기록 작성'
        : '새 기록 작성'

  return (
    <div>
      <PageHeader
        title={title}
        description="키보드 타이핑과 필기 입력을 모두 사용할 수 있습니다."
        action={
          <button
            type="button"
            onClick={() => void navigate(listPath)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
          >
            목록으로
          </button>
        }
      />
      <LogForm
        existing={numericId ? existing : undefined}
        fixedKind={fixedKind}
        onSubmit={save}
        onDelete={numericId ? () => void remove() : undefined}
      />
    </div>
  )
}
