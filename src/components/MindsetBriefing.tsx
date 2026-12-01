import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { LogEntry } from '../db/types'
import { todayISO } from '../lib/date'
import { mindTrend } from '../lib/stats'
import { cx } from '../lib/utils'
import { Badge, Button, Card, CardHeader, EmptyState } from './ui'

interface MindsetBriefingProps {
  logs: LogEntry[]
  habitStreak: number
  arousalZone: { inZone: number; total: number } | null
}

function average(values: Array<number | null | undefined>): number | null {
  const nums = values.filter(
    (value): value is number => typeof value === 'number' && !Number.isNaN(value),
  )
  if (nums.length === 0) return null
  return Math.round((nums.reduce((sum, value) => sum + value, 0) / nums.length) * 10) / 10
}

function trendTone(
  current: number | null,
  previous: number | null,
  lowerIsBetter = false,
): { text: string; className: string } {
  if (current === null || previous === null) return { text: '–', className: 'text-slate-400' }
  const diff = current - previous
  if (Math.abs(diff) < 0.3) return { text: '변화 없음', className: 'text-slate-400' }
  const improved = lowerIsBetter ? diff < 0 : diff > 0
  return improved
    ? { text: '개선', className: 'text-emerald-600' }
    : { text: '주의', className: 'text-red-600' }
}

export function MindsetBriefing({ logs, habitStreak, arousalZone }: MindsetBriefingProps) {
  const trend = useMemo(() => mindTrend(logs).slice(-10).reverse(), [logs])
  const recent = trend.slice(0, 5)
  const previous = trend.slice(5, 10)
  const confidenceAvg = average(recent.map((item) => item.confidence))
  const focusAvg = average(recent.map((item) => item.focus))
  const stressAvg = average(recent.map((item) => item.stress))
  const checkedToday = trend[0]?.date === todayISO()
  const stressWarning = recent.filter((item) => (item.stress ?? 0) >= 4).length >= 3
  const [breathLeft, setBreathLeft] = useState(0)

  useEffect(() => {
    if (breathLeft <= 0) return
    const timer = window.setTimeout(() => setBreathLeft((seconds) => seconds - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [breathLeft])

  const topEmotions = useMemo(() => {
    const counts = new Map<string, number>()
    const recentLogs = [...logs]
      .filter((log) => log.mind)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 10)
    for (const log of recentLogs) {
      for (const emotion of log.mind.emotions) {
        counts.set(emotion, (counts.get(emotion) ?? 0) + 1)
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3)
  }, [logs])

  const metrics = [
    {
      label: '자신감',
      value: confidenceAvg,
      tone: trendTone(confidenceAvg, average(previous.map((item) => item.confidence))),
    },
    {
      label: '집중도',
      value: focusAvg,
      tone: trendTone(focusAvg, average(previous.map((item) => item.focus))),
    },
    {
      label: '스트레스',
      value: stressAvg,
      tone: trendTone(stressAvg, average(previous.map((item) => item.stress)), true),
    },
  ]

  return (
    <Card className="surface">
      <CardHeader title="오늘의 마인드 브리핑" />
      <div className="space-y-4 p-4">
        {trend.length === 0 ? (
          <EmptyState
            title="아직 멘탈 체크 기록이 없습니다."
            description="기록 작성 시 멘탈 체크를 함께 입력하면 상태 요약이 표시됩니다."
            action={
              <Link to="/logs/new">
                <Button>기록 작성</Button>
              </Link>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              {metrics.map((metric) => (
                <div key={metric.label} className="rounded-xl border border-slate-200 p-3 text-center">
                  <p className="text-xs text-slate-500">{metric.label}</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">{metric.value ?? '–'}</p>
                  <p className={cx('text-xs', metric.tone.className)}>최근 5회 · {metric.tone.text}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {habitStreak > 0 ? (
                <Badge color="emerald">마인드 훈련 {habitStreak}일 연속</Badge>
              ) : null}
              {arousalZone ? (
                <Badge color={arousalZone.inZone / arousalZone.total >= 0.6 ? 'sky' : 'amber'}>
                  최근 경기 각성도 존 안 {arousalZone.inZone}/{arousalZone.total}
                </Badge>
              ) : null}
              {topEmotions.map(([emotion, count]) => (
                <Badge key={emotion}>
                  {emotion} {count}회
                </Badge>
              ))}
            </div>

            {stressWarning ? (
              <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                최근 스트레스가 높은 날이 이어지고 있어요. 회복과 휴식을 먼저 챙겨보세요.
                (기록 기반 참고 정보이며 진단이 아닙니다.)
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              {checkedToday ? (
                <p className="text-sm text-emerald-700">오늘 멘탈 체크 완료 ✓</p>
              ) : (
                <p className="text-sm text-slate-600">오늘 멘탈 체크가 아직 없습니다.</p>
              )}
              <div className="flex items-center gap-2">
                {breathLeft > 0 ? (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5">
                    <span className="text-sm font-bold text-emerald-700">{breathLeft}초</span>
                    <span className="text-xs text-slate-500">4초 들이쉬고 · 6초 내쉬기</span>
                    <button
                      type="button"
                      onClick={() => setBreathLeft(0)}
                      className="text-xs text-slate-500 hover:text-slate-700"
                    >
                      정지
                    </button>
                  </div>
                ) : (
                  <Button type="button" size="sm" variant="secondary" onClick={() => setBreathLeft(60)}>
                    60초 호흡
                  </Button>
                )}
                {!checkedToday ? (
                  <Link to="/logs/new">
                    <Button type="button" size="sm">
                      체크하러 가기
                    </Button>
                  </Link>
                ) : null}
              </div>
            </div>
          </>
        )}
      </div>
    </Card>
  )
}
