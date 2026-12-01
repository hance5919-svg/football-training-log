import {
  addDays,
  format,
  parseISO,
  startOfWeek,
} from 'date-fns'
import { ko } from 'date-fns/locale'

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

export function startOfWeekISO(date: string | Date = new Date()): string {
  const base = typeof date === 'string' ? parseISO(date) : date
  return format(startOfWeek(base, { weekStartsOn: 1 }), 'yyyy-MM-dd')
}

export function addDaysISO(date: string, days: number): string {
  return format(addDays(parseISO(date), days), 'yyyy-MM-dd')
}

export function formatKoreanDate(date: string): string {
  return format(parseISO(date), 'M월 d일 (EEE)', { locale: ko })
}

export function formatShortDate(date: string): string {
  return format(parseISO(date), 'M/d (EEE)', { locale: ko })
}

export function formatWeekRange(weekStart: string): string {
  const end = addDaysISO(weekStart, 6)
  return `${formatShortDate(weekStart)} ~ ${formatShortDate(end)}`
}

export function timestampToISO(ts: number): string {
  return format(new Date(ts), 'yyyy-MM-dd')
}

export function formatDuration(minutes: number): string {
  const safeMinutes = Math.max(0, Math.round(minutes))
  const hours = Math.floor(safeMinutes / 60)
  const rest = safeMinutes % 60
  if (hours === 0) return `${rest}분`
  if (rest === 0) return `${hours}시간`
  return `${hours}시간 ${rest}분`
}
