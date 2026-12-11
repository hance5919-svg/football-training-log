import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { Badge, Button, Card, EmptyState, Input, PageHeader, Select } from '../components/ui'
import { formatKoreanDate } from '../lib/date'

export function TacticsPage({ embedded = false }: { embedded?: boolean }) {
  const notes = useLiveQuery(() => db.tacticNotes.toArray(), [])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')

  const categories = useMemo(() => {
    const set = new Set<string>()
    notes?.forEach((note) => set.add(note.category))
    return [...set].sort()
  }, [notes])

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return (notes ?? [])
      .filter((note) => (category === 'all' ? true : note.category === category))
      .filter((note) => {
        if (!keyword) return true
        return [note.title, note.situation, note.principle, note.unitRole, note.myRole]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(keyword))
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1))
  }, [notes, query, category])

  return (
    <div>
      {!embedded ? (
        <PageHeader
          title="전술 노트"
          description="전술판에 직접 그리고 상황별로 정리합니다."
          action={
            <Link to="/tactics/new">
              <Button>새 전술 노트</Button>
            </Link>
          }
        />
      ) : (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-600">경기의 전술 상황, 포메이션, 역할을 전술판과 함께 정리합니다.</p>
          <Link to="/tactics/new">
            <Button>새 전술 노트</Button>
          </Link>
        </div>
      )}

      <Card className="mb-6 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            placeholder="제목, 상황, 원칙 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="전술 노트 검색"
          />
          <Select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="전술 분류 필터">
            <option value="all">전체 분류</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="아직 전술 노트가 없습니다."
          description="훈련이나 경기에서 배운 전술을 전술판과 함께 기록해 보세요."
          action={
            <Link to="/tactics/new">
              <Button>전술 노트 작성하기</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((note) => (
            <Card key={note.id} className="overflow-hidden">
              {note.boardThumb ? (
                <img src={note.boardThumb} alt={`${note.title} 전술 보드`} className="h-40 w-full object-cover" />
              ) : (
                <div className="flex h-40 items-center justify-center bg-slate-100 text-sm text-slate-500">
                  보드 없음
                </div>
              )}
              <div className="p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge color="emerald">{note.category}</Badge>
                  <Badge>{note.formation}</Badge>
                  <span className="text-xs text-slate-500">{formatKoreanDate(note.date)}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{note.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">{note.principle ?? note.situation}</p>
                {note.tags.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {note.tags.map((tag) => (
                      <Badge key={tag}>{tag}</Badge>
                    ))}
                  </div>
                ) : null}
                <Link
                  to={`/tactics/${note.id}`}
                  className="mt-3 inline-block rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
                >
                  상세
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
