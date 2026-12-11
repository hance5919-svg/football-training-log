import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { LogEntry } from '../db/types'
import { Badge, Button, Card, EmptyState, Input, PageHeader, Select } from '../components/ui'
import { hasBoardContent } from '../lib/board'
import { KIND_LABEL, MATCH_TYPE_LABEL, TYPE_LABEL } from '../lib/labels'
import { calcLoad } from '../lib/stats'
import { formatDuration, formatKoreanDate } from '../lib/date'

interface LogsPageProps {
  fixedKind?: 'training' | 'match'
}

export function LogsPage({ fixedKind }: LogsPageProps) {
  const logs = useLiveQuery(() => db.logs.toArray(), [])
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<'all' | LogEntry['kind']>(fixedKind ?? 'all')
  const [typeFilter, setTypeFilter] = useState<'all' | LogEntry['type']>('all')
  const [tag, setTag] = useState('all')

  const effectiveKind = fixedKind ?? kind

  const allTags = useMemo(() => {
    const set = new Set<string>()
    logs
      ?.filter((log) => (effectiveKind === 'all' ? true : log.kind === effectiveKind))
      .forEach((log) => log.tags.forEach((item) => set.add(item)))
    return [...set].sort()
  }, [logs, effectiveKind])

  const filtered = useMemo(() => {
    const base = logs ?? []
    const keyword = query.trim().toLowerCase()
    return base
      .filter((log) => (effectiveKind === 'all' ? true : log.kind === effectiveKind))
      .filter((log) => (typeFilter === 'all' ? true : log.type === typeFilter))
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
  }, [logs, query, effectiveKind, typeFilter, tag])

  const newPath = fixedKind === 'match' ? '/matches/new' : fixedKind === 'training' ? '/training/new' : '/logs/new'
  const detailPath = (id?: number) =>
    fixedKind === 'match' ? `/matches/${id}` : fixedKind === 'training' ? `/training/${id}` : `/logs/${id}`

  return (
    <div>
      <PageHeader
        title={fixedKind === 'training' ? '훈련 기록' : fixedKind === 'match' ? '경기 기록' : '기록'}
        description={
          fixedKind === 'training'
            ? '개인·팀·전술 훈련과 단계별 훈련 그림 설명을 기록합니다.'
            : fixedKind === 'match'
              ? '경기 결과와 장면별 전술판을 함께 기록합니다.'
              : '훈련과 경기를 관리합니다.'
        }
        action={
          <Link to={newPath}>
            <Button>{fixedKind === 'training' ? '새 훈련 기록' : fixedKind === 'match' ? '새 경기 기록' : '새 기록 작성'}</Button>
          </Link>
        }
      />

      <Card className="mb-6 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Input
              placeholder={fixedKind === 'match' ? '제목, 내용, 상대팀 검색' : '제목, 훈련 내용 검색'}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="기록 검색"
            />
          </div>
          {fixedKind ? (
            <div>
              <Select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)}
                aria-label="유형 필터"
              >
                <option value="all">{fixedKind === 'match' ? '전체 경기 유형' : '전체 훈련 유형'}</option>
                {(Object.keys(TYPE_LABEL) as Array<LogEntry['type']>).map((key) => (
                  <option key={key} value={key}>
                    {fixedKind === 'match' ? MATCH_TYPE_LABEL[key] : TYPE_LABEL[key]}
                  </option>
                ))}
              </Select>
            </div>
          ) : (
            <div>
              <Select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)} aria-label="기록 종류 필터">
                <option value="all">전체 종류</option>
                <option value="training">훈련</option>
                <option value="match">경기</option>
              </Select>
            </div>
          )}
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
          title={fixedKind === 'match' ? '아직 경기 기록이 없습니다.' : fixedKind === 'training' ? '아직 훈련 기록이 없습니다.' : '아직 기록이 없습니다.'}
          description={fixedKind === 'match' ? '경기 결과와 장면별 전술판을 기록해 보세요.' : '오늘의 훈련을 기록해 보세요.'}
          action={
            <Link to={newPath}>
              <Button>{fixedKind === 'match' ? '경기 기록 작성하기' : '훈련 기록 작성하기'}</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((log) => {
            const segmentBoardCount = log.segments?.filter((s) => hasBoardContent(s.boardVector)).length ?? 0
            const sceneBoardCount = log.scenes?.filter((s) => hasBoardContent(s.boardVector)).length ?? 0
            return (
              <Card key={log.id} className="p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      {!fixedKind ? (
                        <Badge color={log.kind === 'match' ? 'sky' : 'emerald'}>{KIND_LABEL[log.kind]}</Badge>
                      ) : null}
                      <Badge>{log.kind === 'match' ? MATCH_TYPE_LABEL[log.type] : TYPE_LABEL[log.type]}</Badge>
                      {segmentBoardCount > 0 ? (
                        <Badge color="emerald">🎨 훈련 그림 설명 {segmentBoardCount}건</Badge>
                      ) : null}
                      {sceneBoardCount > 0 ? (
                        <Badge color="emerald">🎨 장면 전술판 {sceneBoardCount}건</Badge>
                      ) : null}
                      {log.handwriting && Object.keys(log.handwriting).length > 0 ? (
                        <Badge>✏️ 필기 포함</Badge>
                      ) : null}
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
                    to={detailPath(log.id)}
                    className="self-start rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    상세
                  </Link>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
