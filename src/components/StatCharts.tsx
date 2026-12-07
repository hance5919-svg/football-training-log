import { defaultBenchmarkFor } from '../lib/benchmarks'
import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { db } from '../db/db'
import type { LogEntry } from '../db/types'
import { TYPE_LABEL } from '../lib/labels'
import { formatShortDate, formatWeekRange, startOfWeekISO } from '../lib/date'
import { weeklySeries } from '../lib/stats'
import { Card, CardHeader, EmptyState } from './ui'

/* 칼라 시스템: loud #FF8A1C / second #121214 / 이전 기간은 회색 점선 */
const C = {
  loud: '#ff8a1c',
  second: '#121214',
  prev: '#a8a5a0',
  stress: '#dc2626',
}

const TYPES = ['team', 'individual', 'gym', 'recovery'] as const

interface StatChartsProps {
  logs: LogEntry[]
  range?: 4 | 12
}

function countByType(logs: LogEntry[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const log of logs) {
    counts[log.type] = (counts[log.type] ?? 0) + 1
  }
  return counts
}

export function StatCharts({ logs, range = 4 }: StatChartsProps) {
  const profile = useLiveQuery(() => db.profile.get('me'), [])
  const series = useMemo(() => weeklySeries(logs, range), [logs, range])
  const prevSeries = useMemo(() => weeklySeries(logs, range, range), [logs, range])
  // 직접 입력하지 않았다면 연령대에 맞는 출처 있는 기준값(lib/benchmarks.ts)을 쓴다.
  const fallback = defaultBenchmarkFor(profile?.ageGroup)
  const benchMinutes = profile?.benchWeeklyMinutes ?? fallback.weeklyMinutes
  const benchLoad = profile?.benchWeeklyLoad ?? fallback.weeklyLoad

  const chartData = useMemo(
    () =>
      series.map((week, index) => ({
        label: formatShortDate(week.weekStart),
        minutes: week.minutes,
        load: week.load,
        prevMinutes: prevSeries[index]?.minutes ?? null,
        prevLoad: prevSeries[index]?.load ?? null,
      })),
    [series, prevSeries],
  )

  const distData = useMemo(() => {
    const curWeekStarts = new Set(series.map((week) => week.weekStart))
    const prevWeekStarts = new Set(prevSeries.map((week) => week.weekStart))
    const current = countByType(logs.filter((log) => curWeekStarts.has(startOfWeekISO(log.date))))
    const prev = countByType(logs.filter((log) => prevWeekStarts.has(startOfWeekISO(log.date))))
    return TYPES.map((type) => ({
      name: TYPE_LABEL[type],
      현재: current[type] ?? 0,
      이전: prev[type] ?? 0,
    }))
  }, [logs, series, prevSeries])

  const mindData = useMemo(
    () =>
      series.map((week, index) => ({
        label: formatShortDate(week.weekStart),
        confidence: week.confidenceAvg,
        focus: week.focusAvg,
        stress: week.stressAvg,
        prevConfidence: prevSeries[index]?.confidenceAvg ?? null,
        prevFocus: prevSeries[index]?.focusAvg ?? null,
        prevStress: prevSeries[index]?.stressAvg ?? null,
      })),
    [series, prevSeries],
  )
  const hasMindData = mindData.some(
    (item) => item.confidence !== null || item.focus !== null || item.stress !== null,
  )

  if (logs.length === 0) {
    return <EmptyState title="분석할 기록이 없습니다." description="기록을 조금 더 쌓으면 변화가 보입니다." />
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader title={`${formatWeekRange(series[0]?.weekStart ?? '')} 훈련량`} />
        <div className="h-72 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis yAxisId="minutes" />
              <YAxis yAxisId="load" orientation="right" />
              <Tooltip />
              <Legend />
              <ReferenceLine
                yAxisId="minutes"
                y={benchMinutes}
                stroke={C.second}
                strokeDasharray="6 4"
                ifOverflow="extendDomain"
                label={{ value: '엘리트 참고(시간)', position: 'insideTopLeft', fill: '#787571', fontSize: 11 }}
              />
              <ReferenceLine
                yAxisId="load"
                y={benchLoad}
                stroke={C.second}
                strokeDasharray="6 4"
                ifOverflow="extendDomain"
                label={{ value: '엘리트 참고(부하)', position: 'insideTopRight', fill: '#787571', fontSize: 11 }}
              />
              <Line yAxisId="minutes" type="monotone" dataKey="minutes" name="훈련 시간(분)" stroke={C.loud} strokeWidth={2} dot={false} />
              <Line yAxisId="load" type="monotone" dataKey="load" name="훈련 부하" stroke={C.second} strokeWidth={2} dot={false} />
              <Line
                yAxisId="minutes"
                type="monotone"
                dataKey="prevMinutes"
                name="이전 기간 시간"
                stroke={C.prev}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
              />
              <Line
                yAxisId="load"
                type="monotone"
                dataKey="prevLoad"
                name="이전 기간 부하"
                stroke={C.prev}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <CardHeader title={`훈련 유형 분포 (최근 ${range}주 vs 이전)`} />
        <div className="h-72 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={distData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="현재" name={`최근 ${range}주`} fill={C.loud} radius={[6, 6, 0, 0]} />
              <Bar dataKey="이전" name="이전 기간" fill={C.prev} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card>
        <CardHeader title="마인드 변화 (주간 평균)" />
        <div className="h-72 p-4">
          {!hasMindData ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">
              멘탈 체크 기록이 아직 없습니다.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mindData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis domain={[1, 5]} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="confidence" name="자신감" stroke={C.loud} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="focus" name="집중도" stroke={C.second} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="stress" name="스트레스" stroke={C.stress} strokeWidth={2} dot={false} />
                <Line
                  type="monotone"
                  dataKey="prevConfidence"
                  name="이전 자신감"
                  stroke={C.prev}
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="prevFocus"
                  name="이전 집중도"
                  stroke={C.prev}
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="prevStress"
                  name="이전 스트레스"
                  stroke={C.prev}
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </div>
  )
}
