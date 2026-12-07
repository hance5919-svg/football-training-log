import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { AgeGroup, TeamShareFile, WeeklyShareStat } from '../db/types'
import { BENCHMARKS, defaultBenchmarkFor, type Benchmark } from '../lib/benchmarks'
import { formatShortDate, startOfWeekISO, todayISO } from '../lib/date'
import { percentileIn, recentAverage } from '../lib/share'
import { cx } from '../lib/utils'
import { Badge, Card, CardHeader } from './ui'

/**
 * 고정 비교판: 고르지 않아도 항상 같은 기준(내 연령 엘리트 아카데미, 프로 1군, 우리 팀 평균)과
 * 내 기록을 숫자·그래프로 나란히 보여 주고, '다음 단계까지 얼마' 를 알려 동기부여한다.
 */

const COLOR = { me: '#ff8a1c', academy: '#121214', pro: '#7c3aed', team: '#0284c7' }

interface Ref {
  key: 'academy' | 'pro' | 'team'
  label: string
  short: string
  load: number
  minutes: number
  sessions: number
  color: string
  bench?: Benchmark
}

function refsFor(ageGroup: AgeGroup | undefined, team?: TeamShareFile): Ref[] {
  const academy = defaultBenchmarkFor(ageGroup === 'adult' ? 'U18' : ageGroup)
  const pro = BENCHMARKS.find((item) => item.id === 'pro-first')!
  const refs: Ref[] = [
    { key: 'academy', label: academy.label, short: `엘리트 ${academy.ageGroup ?? 'U15'}`, load: academy.weeklyLoad, minutes: academy.weeklyMinutes, sessions: academy.weeklySessions, color: COLOR.academy, bench: academy },
    { key: 'pro', label: pro.label, short: '프로 1군', load: pro.weeklyLoad, minutes: pro.weeklyMinutes, sessions: pro.weeklySessions, color: COLOR.pro, bench: pro },
  ]
  if (team) {
    refs.push({ key: 'team', label: `우리 팀 평균 (${team.playerCount}명)`, short: '우리 팀', load: team.averages.weeklyLoad, minutes: team.averages.weeklyMinutes, sessions: team.averages.weeklySessions, color: COLOR.team })
  }
  return refs
}

function Ring({ value }: { value: number }) {
  const r = 42
  const c = 2 * Math.PI * r
  const shown = Math.min(100, value)
  return (
    <svg viewBox="0 0 100 100" className="h-28 w-28 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="10" />
      <circle cx="50" cy="50" r={r} fill="none" stroke={COLOR.me} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(shown / 100) * c} ${c}`} />
    </svg>
  )
}

function MetricRow({ label, unit, mine, refs, pick }: { label: string; unit: string; mine: number; refs: Ref[]; pick: (ref: Ref) => number }) {
  const max = Math.max(mine, ...refs.map(pick), 1) * 1.08
  const academy = pick(refs[0])
  const pct = academy > 0 ? Math.round((mine / academy) * 100) : 0
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <p className="text-xs text-slate-500">
          엘리트 대비 <b className={cx('text-sm', pct >= 90 ? 'text-emerald-700' : 'text-slate-900')}>{pct}%</b>
        </p>
      </div>
      <div className="relative mt-2 h-7 rounded-full bg-slate-100">
        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(mine / max) * 100}%`, background: COLOR.me }} />
        <span className="absolute inset-y-0 left-3 flex items-center text-xs font-bold text-white mix-blend-normal">
          나 {Math.round(mine).toLocaleString()}
          {unit}
        </span>
        {refs.map((ref) => (
          <span
            key={ref.key}
            title={`${ref.short} ${Math.round(pick(ref)).toLocaleString()}${unit}`}
            className="absolute -top-1 bottom-[-4px] w-0.5"
            style={{ left: `${(pick(ref) / max) * 100}%`, background: ref.color }}
          />
        ))}
      </div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
        {refs.map((ref) => (
          <span key={ref.key} className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: ref.color }} />
            {ref.short} {Math.round(pick(ref)).toLocaleString()}
            {unit}
          </span>
        ))}
      </div>
    </div>
  )
}

export function CompareBoard({ weeks, ageGroup, team }: { weeks: WeeklyShareStat[]; ageGroup?: AgeGroup; team?: TeamShareFile }) {
  const refs = refsFor(ageGroup, team)
  const academy = refs[0]
  const pro = refs[1]
  const teamRef = refs.find((ref) => ref.key === 'team')
  const current = startOfWeekISO(todayISO())
  const thisWeek = weeks.find((week) => week.weekStart === current)
  const thisLoad = thisWeek?.load ?? 0
  const weekPct = Math.round((thisLoad / academy.load) * 100)
  const remaining = Math.max(0, academy.load - thisLoad)
  const myLoad = recentAverage(weeks, 'load')
  const myMinutes = recentAverage(weeks, 'minutes')
  const mySessions = recentAverage(weeks, 'sessions')
  const done = weeks.filter((week) => week.weekStart < current)
  const hitWeeks = done.filter((week) => week.load >= academy.load * 0.9).length
  const percentile = team ? percentileIn(team.loadDistribution, Math.round(myLoad / 100) * 100) : null

  // 사다리: 기준들과 내 4주 평균을 부하 순으로 세운다
  const ladder = [...refs.map((ref) => ({ key: ref.key, label: ref.short, load: ref.load, color: ref.color, me: false })), { key: 'me', label: '나 (4주 평균)', load: myLoad, color: COLOR.me, me: true }].sort((a, b) => b.load - a.load)
  const myIndex = ladder.findIndex((item) => item.me)
  const nextUp = myIndex > 0 ? ladder[myIndex - 1] : null

  const chartData = weeks.map((week) => ({ label: formatShortDate(week.weekStart).split(' ')[0], load: week.load, current: week.weekStart === current }))
  const lastWeekLoad = done[done.length - 1]?.load ?? 0

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl bg-[#121214] p-5 text-white shadow-sm">
        <div className="flex items-center gap-5">
          <div className="relative">
            <Ring value={weekPct} />
            <span className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold">{weekPct}%</span>
              <span className="text-[10px] text-white/60">이번 주</span>
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-white/60">이번 주 훈련 부하 vs {academy.short} 주간 평균</p>
            <p className="mt-1 text-2xl font-bold">
              {thisLoad.toLocaleString()} <span className="text-base font-medium text-white/50">/ {academy.load.toLocaleString()}</span>
            </p>
            <p className="mt-2 text-sm text-[#ffb975]">
              {remaining === 0 ? '🎉 이번 주 엘리트 아카데미 수준 달성! 이제 회복도 챙겨요.' : `보통 강도(RPE 5)로 약 ${Math.ceil(remaining / 5)}분 더 하면 엘리트 수준이에요 🔥`}
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/5 p-2">
            <p className="text-[11px] text-white/60">기준 달성 주</p>
            <p className="text-lg font-bold">
              {hitWeeks}/{done.length}
            </p>
          </div>
          <div className="rounded-xl bg-white/5 p-2">
            <p className="text-[11px] text-white/60">팀 내 위치</p>
            <p className="text-lg font-bold">{percentile === null ? '-' : percentile >= 50 ? `상위 ${Math.max(1, 100 - percentile)}%` : `하위 ${Math.max(1, percentile)}%`}</p>
          </div>
          <div className="rounded-xl bg-white/5 p-2">
            <p className="text-[11px] text-white/60">프로 1군 대비</p>
            <p className="text-lg font-bold">{Math.round((myLoad / pro.load) * 100)}%</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="🪜 나의 위치 사다리 (주간 부하)" />
          <ol className="p-4">
            {ladder.map((item) => (
              <li key={item.key} className={cx('flex items-center gap-3 rounded-xl px-3 py-2.5', item.me ? 'bg-orange-50 ring-2 ring-[#ff8a1c]' : '')}>
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: item.color }} />
                <span className={cx('flex-1 text-sm', item.me ? 'font-bold text-slate-900' : 'text-slate-700')}>{item.label}</span>
                <span className="text-sm font-semibold tabular-nums text-slate-900">{item.load.toLocaleString()}</span>
              </li>
            ))}
          </ol>
          <p className="border-t border-slate-100 px-4 py-3 text-sm text-slate-700">
            {myLoad === 0
              ? '한 주 이상 기록하면 내 자리가 나타나요.'
              : nextUp
                ? `다음 단계 ‘${nextUp.label}’까지 주간 부하 +${(nextUp.load - myLoad).toLocaleString()}`
                : '모든 기준보다 위예요! 부상 없이 꾸준히 유지하는 게 다음 목표예요.'}
          </p>
        </Card>

        <Card>
          <CardHeader title="📈 최근 8주 내 부하와 기준선" />
          <div className="h-64 p-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 16, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[0, (max: number) => Math.max(max, pro.load, academy.load, teamRef?.load ?? 0) * 1.1]} />
                <Tooltip formatter={(value) => [Number(value).toLocaleString(), '내 부하']} />
                <ReferenceLine y={academy.load} stroke={COLOR.academy} strokeDasharray="6 4" label={{ value: academy.short, position: 'insideTopLeft', fontSize: 10, fill: COLOR.academy }} />
                <ReferenceLine y={pro.load} stroke={COLOR.pro} strokeDasharray="2 3" label={{ value: '프로 1군', position: 'insideBottomLeft', fontSize: 10, fill: COLOR.pro }} />
                {teamRef ? <ReferenceLine y={teamRef.load} stroke={COLOR.team} strokeDasharray="4 2" label={{ value: '우리 팀', position: 'insideTopRight', fontSize: 10, fill: COLOR.team }} /> : null}
                <Bar dataKey="load" radius={[6, 6, 0, 0]}>
                  {chartData.map((item) => (
                    <Cell key={item.label} fill={item.current ? '#ffb975' : COLOR.me} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="px-4 pb-3 text-xs text-slate-500">연한 막대는 진행 중인 이번 주예요.</p>
        </Card>
      </div>

      <Card>
        <CardHeader title="📊 항목별 비교 (지난 4주 평균)" />
        <div className="space-y-5 p-4">
          <MetricRow label="주간 훈련 시간" unit="분" mine={myMinutes} refs={refs} pick={(ref) => ref.minutes} />
          <MetricRow label="주간 훈련 부하 (시간×RPE)" unit="" mine={myLoad} refs={refs} pick={(ref) => ref.load} />
          <MetricRow label="주간 훈련·경기 횟수" unit="회" mine={mySessions} refs={refs} pick={(ref) => ref.sessions} />
          {lastWeekLoad > 0 && myLoad > 0 && lastWeekLoad > myLoad * 1.5 ? (
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">지난주 부하가 4주 평균보다 50% 이상 많아요. 갑자기 늘리면 다치기 쉬우니 회복도 계획해 주세요.</p>
          ) : null}
          <div className="space-y-1 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600">
            {[academy, pro].map((ref) => (
              <p key={ref.key}>
                {ref.label} {ref.bench!.estimate ? <Badge color="amber">추정치</Badge> : <Badge color="emerald">논문 수치</Badge>} 출처:{' '}
                <a href={ref.bench!.source.url} target="_blank" rel="noreferrer" className="text-sky-700 underline">
                  {ref.bench!.source.title}
                </a>
              </p>
            ))}
            <p>국가대표팀 주간 부하는 공개 자료가 없어 프로 1군으로 대신해요. 기준선은 많이 하라는 뜻이 아니라, 내 나이에 맞는 꾸준함을 확인하는 선이에요.</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
