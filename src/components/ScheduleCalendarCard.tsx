import { useMemo, useState } from 'react'
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  parseISO,
  startOfMonth,
} from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { ScheduleItem } from '../db/types'
import { formatKoreanDate, formatWeekRange, todayISO } from '../lib/date'
import { KIND_LABEL } from '../lib/labels'
import { addSchedule, updateSchedule } from '../lib/repo'
import { cx } from '../lib/utils'
import { Badge, Button, Card, CardHeader, Input, Label, Select } from './ui'

const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일']

interface ScheduleCalendarCardProps {
  weekStart: string
}

function isoOf(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

function DayCell({
  iso,
  items,
  selected,
  isToday,
  compact,
  onSelect,
}: {
  iso: string
  items: ScheduleItem[]
  selected: boolean
  isToday: boolean
  compact: boolean
  onSelect: (iso: string) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(iso)}
      className={cx(
        'rounded-lg border p-1.5 text-left transition-colors',
        selected ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200 bg-white hover:bg-slate-50',
        compact ? 'min-h-14' : 'min-h-20',
      )}
    >
      <span className={cx('text-xs font-medium', isToday ? 'text-emerald-700' : 'text-slate-600')}>
        {Number(iso.slice(8, 10))}
      </span>
      <div className="mt-1 flex flex-wrap items-center gap-1">
        {items.slice(0, 3).map((item) => (
          <span
            key={item.id}
            title={item.title}
            className={cx('inline-block h-1.5 w-1.5 rounded-full', item.kind === 'match' ? 'bg-sky-500' : 'bg-emerald-500')}
          />
        ))}
        {items.length > 3 ? (
          <span className="text-[10px] text-slate-500">+{items.length - 3}</span>
        ) : null}
      </div>
    </button>
  )
}

export function ScheduleCalendarCard({ weekStart: initialWeekStart }: ScheduleCalendarCardProps) {
  const schedules = useLiveQuery(() => db.schedules.toArray(), [])
  const today = todayISO()
  const [view, setView] = useState<'week' | 'month'>('week')
  const [weekAnchor, setWeekAnchor] = useState(initialWeekStart)
  const [monthAnchor, setMonthAnchor] = useState(() => format(startOfMonth(new Date()), 'yyyy-MM-dd'))
  const [selectedDate, setSelectedDate] = useState(() => {
    const weekEnd = format(addDays(parseISO(initialWeekStart), 6), 'yyyy-MM-dd')
    const now = todayISO()
    return now >= initialWeekStart && now <= weekEnd ? now : initialWeekStart
  })
  const [kind, setKind] = useState<'training' | 'match'>('training')
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('')

  const byDate = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>()
    for (const item of schedules ?? []) {
      const list = map.get(item.date) ?? []
      list.push(item)
      map.set(item.date, list)
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
    }
    return map
  }, [schedules])

  const selectedItems = byDate.get(selectedDate) ?? []

  const viewDays = useMemo(() => {
    if (view === 'week') {
      return eachDayOfInterval({ start: parseISO(weekAnchor), end: addDays(parseISO(weekAnchor), 6) })
    }
    return eachDayOfInterval({ start: parseISO(monthAnchor), end: endOfMonth(parseISO(monthAnchor)) })
  }, [view, weekAnchor, monthAnchor])

  const leadingBlanks = view === 'month' ? (getDay(viewDays[0]) + 6) % 7 : 0
  const navLabel = view === 'week' ? formatWeekRange(weekAnchor) : format(parseISO(monthAnchor), 'yyyy년 M월')

  const shiftWeek = (delta: number) => {
    setWeekAnchor((prev) => format(addDays(parseISO(prev), 7 * delta), 'yyyy-MM-dd'))
  }

  const shiftMonth = (delta: number) => {
    setMonthAnchor((prev) => format(addMonths(parseISO(prev), delta), 'yyyy-MM-dd'))
  }

  const shift = (delta: number) => {
    if (view === 'week') shiftWeek(delta)
    else shiftMonth(delta)
  }

  const goToday = () => {
    setWeekAnchor(initialWeekStart)
    setMonthAnchor(format(startOfMonth(new Date()), 'yyyy-MM-dd'))
    setSelectedDate(today)
  }

  const add = async () => {
    if (!title.trim()) return
    await addSchedule({
      date: selectedDate,
      kind,
      title: title.trim(),
      time: time || undefined,
      done: false,
    })
    setTitle('')
    setTime('')
  }

  const toggleDone = async (item: ScheduleItem) => {
    if (!item.id) return
    await updateSchedule(item.id, { done: !item.done })
  }

  const remove = async (item: ScheduleItem) => {
    if (!item.id) return
    await db.schedules.delete(item.id)
  }

  return (
    <Card>
      <CardHeader
        title="캘린더"
        action={
          <div className="flex items-center gap-1">
            <Button type="button" size="sm" variant={view === 'week' ? 'primary' : 'secondary'} onClick={() => setView('week')}>
              주간
            </Button>
            <Button type="button" size="sm" variant={view === 'month' ? 'primary' : 'secondary'} onClick={() => setView('month')}>
              월간
            </Button>
          </div>
        }
      />
      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={() => shift(-1)} aria-label="이전">
            ‹
          </Button>
          <p className="text-sm font-medium text-slate-700">{navLabel}</p>
          <div className="flex items-center gap-1">
            <Button type="button" size="sm" variant="ghost" onClick={goToday}>
              오늘
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => shift(1)} aria-label="다음">
              ›
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_LABELS.map((label) => (
            <div key={label} className="pb-1 text-center text-[11px] font-medium text-slate-500">
              {label}
            </div>
          ))}
          {Array.from({ length: leadingBlanks }).map((_, index) => (
            <div key={`blank-${index}`} />
          ))}
          {viewDays.map((day) => {
            const iso = isoOf(day)
            return (
              <DayCell
                key={iso}
                iso={iso}
                items={byDate.get(iso) ?? []}
                selected={selectedDate === iso}
                isToday={today === iso}
                compact={view === 'month'}
                onSelect={setSelectedDate}
              />
            )
          })}
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">{formatKoreanDate(selectedDate)} 일정</p>
          {selectedItems.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-sm text-slate-500">
              선택한 날짜에 일정이 없습니다. 아래에서 추가할 수 있습니다.
            </p>
          ) : (
            <div className="space-y-2">
              {selectedItems.map((item) => (
                <div key={item.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                  <input
                    type="checkbox"
                    checked={!!item.done}
                    onChange={() => void toggleDone(item)}
                    aria-label="완료 표시"
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge color={item.kind === 'match' ? 'sky' : 'emerald'}>
                        {KIND_LABEL[item.kind]}
                      </Badge>
                      {item.time ? <span className="text-xs text-slate-500">{item.time}</span> : null}
                    </div>
                    <p
                      className={
                        item.done
                          ? 'mt-0.5 truncate text-sm text-slate-400 line-through'
                          : 'mt-0.5 truncate text-sm font-medium text-slate-900'
                      }
                    >
                      {item.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void remove(item)}
                    className="rounded-lg border border-red-300 px-2.5 py-1.5 text-xs text-red-600 hover:bg-red-50"
                    aria-label="일정 삭제"
                  >
                    삭제
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div>
            <Label htmlFor="schedule-title">제목</Label>
            <Input
              id="schedule-title"
              className="text-base"
              placeholder="예) 팀 전술 훈련 / 리그 경기"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  void add()
                }
              }}
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-[160px_140px_140px_auto] sm:items-end">
            <div>
              <Label htmlFor="schedule-date">날짜</Label>
              <Input
                id="schedule-date"
                type="date"
                value={selectedDate}
                onChange={(event) => setSelectedDate(event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="schedule-kind">종류</Label>
              <Select
                id="schedule-kind"
                value={kind}
                onChange={(event) => setKind(event.target.value as 'training' | 'match')}
              >
                <option value="training">훈련</option>
                <option value="match">경기</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="schedule-time">시간</Label>
              <Input
                id="schedule-time"
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
              />
            </div>
            <Button type="button" onClick={() => void add()} disabled={!title.trim()}>
              추가
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}
