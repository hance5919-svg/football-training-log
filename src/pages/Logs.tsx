import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { LogEntry } from '../db/types'
import { Badge, Button, Card, EmptyState, Input, PageHeader, Select } from '../components/ui'
import { KIND_LABEL, TYPE_LABEL } from '../lib/labels'
import { calcLoad } from '../lib/stats'
import { formatDuration, formatKoreanDate } from '../lib/date'

export function LogsPage() {
  const logs = useLiveQuery(() => db.logs.toArray(), [])
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<'all' | LogEntry['kind']>('all')
  const [tag, setTag] = useState('all')

  const allTags = useMemo(() => {
    const set = new Set<string>()
    logs?.forEach((log) => log.tags.forEach((item) => set.add(item)))
    return [...set].sort()
  }, [logs])

  const filtered = useMemo(() => {
    const base = logs ?? []
    const keyword = query.trim().toLowerCase()
    return base
      .filter((log) => (kind === 'all' ? true : log.kind === kind))
      .filter((log) => (tag === 'all' ? true : log.tags.includes(tag)))
      .filter((log) => {
        if (!keyword) return true
        return [
          log.title,
          log.content,
          log.opponent,
          log.strengths,
          log.improvements,
          log.nextAction,
        ]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(keyword))
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1))
  }, [logs, query, kind, tag])

  return (
    <div>
      <PageHeader
        title="기록 목록"
        description="훈련과 경기를 한 곳에서 관리합니다."
        action={
          <Link to="/quick">
            <Button>⚡ 30초 기록</Button>
          </Link>
        }
      />

      <Card className="mb-6 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Input
              placeholder="제목, 내용, 상대팀 검색"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="기록 검색"
            />
          </div>
          <div>
            <Select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)} aria-label="기록 종류 필터">
              <option value="all">전체 종류</option>
              <option value="training">훈련</option>
              <option value="match">경기</option>
            </Select>
          </div>
          <div>
            <Select value={tag} onChange={(event) => setTag(event.target.value)} aria-label="태그 필터">
              <option value="all">전체 태그</option>
              {allTags.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="아직 기록이 없습니다."
          description="오늘의 훈련이나 경기를 기록해 보세요."
          action={
            <Link to="/logs/new">
              <Button>기록 작성하기</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((log) => (
            <Card key={log.id} className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Badge color={log.kind === 'match' ? 'sky' : 'emerald'}>{KIND_LABEL[log.kind]}</Badge>
                    <Badge>{TYPE_LABEL[log.type]}</Badge>
                    <span className="text-xs text-slate-500">{formatKoreanDate(log.date)}</span>
                  </div>
                  <h3 className="truncate text-base font-semibold text-slate-900">
                    {log.title ?? (log.kind === 'match' ? `${log.opponent ?? '경기'}` : '훈련')}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {formatDuration(log.minutes)} · RPE {log.rpe} · 부하 {calcLoad(log)}
                  </p>
                  {log.tags.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {log.tags.map((item) => (
                        <Badge key={item}>{item}</Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
                <Link
                  to={`/logs/${log.id}`}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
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
