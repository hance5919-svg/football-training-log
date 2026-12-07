import { useState } from 'react'
import { StatCharts } from '../components/StatCharts'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { Experiment, ExperimentVerdict } from '../db/types'
import { saveExperiment } from '../lib/repo'
import { addDaysISO, formatShortDate, startOfWeekISO, todayISO } from '../lib/date'
import {
  actionDoneRate,
  badgesFor,
  closedCycles,
  evaluateExperiment,
  findPendingAction,
  hasReflection,
  levelFor,
  totalXp,
  VERDICT_LABEL,
} from '../lib/pdca'
import { cx } from '../lib/utils'
import { mentalCount, weekRecap } from '../lib/mental'
import { Badge, Button, Card, CardHeader, Input, Label, PageHeader, ProgressBar, StatTile, Textarea } from '../components/ui'

const PDCA_STEPS = [
  { key: 'P', title: 'PLAN', desc: '오늘 목표 한 가지', emoji: '🎯' },
  { key: 'D', title: 'DO', desc: '훈련 + 기록', emoji: '⚽' },
  { key: 'C', title: 'CHECK', desc: '다음 행동 실천 검증', emoji: '✔️' },
  { key: 'A', title: 'ACT', desc: '개선 실험으로 굳히기', emoji: '🧪' },
]

function ExperimentForm({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState('')
  const [hypothesis, setHypothesis] = useState('')
  const [action, setAction] = useState('')
  const [days, setDays] = useState(14)
  const save = async () => {
    if (!title.trim() || !action.trim()) return
    await saveExperiment({
      title: title.trim(),
      hypothesis: hypothesis.trim(),
      action: action.trim(),
      startDate: todayISO(),
      endDate: addDaysISO(todayISO(), days - 1),
      status: 'running',
    })
    onDone()
  }
  return (
    <div className="grid gap-3 p-4">
      <div>
        <Label htmlFor="exp-title">실험 이름</Label>
        <Input id="exp-title" placeholder="예) 스캐닝 습관 만들기" value={title} onChange={(event) => setTitle(event.target.value)} />
      </div>
      <div>
        <Label htmlFor="exp-hyp">가설: 만약 ~하면 ~가 좋아질 것이다</Label>
        <Textarea
          id="exp-hyp"
          rows={2}
          placeholder="예) 공 받기 전에 두 번 보면, 첫 터치 후 패스 성공이 늘 것이다"
          value={hypothesis}
          onChange={(event) => setHypothesis(event.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="exp-action">매 훈련에서 할 행동</Label>
        <Input id="exp-action" placeholder="예) 받기 전 어깨 너머 2번 보기" value={action} onChange={(event) => setAction(event.target.value)} />
      </div>
      <div>
        <Label htmlFor="exp-days">기간</Label>
        <div className="mt-1 flex gap-2">
          {[7, 14, 21, 28].map((value) => (
            <button
              key={value}
              id={value === 7 ? 'exp-days' : undefined}
              type="button"
              aria-pressed={days === value}
              onClick={() => setDays(value)}
              className={cx('flex-1 rounded-lg border py-2 text-sm', days === value ? 'border-violet-500 bg-violet-50 font-semibold' : 'border-slate-300')}
            >
              {value / 7}주
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-slate-500">
        실험 기간 동안 기록할 때마다 실천 여부를 체크하고, 끝나면 실험 전 같은 기간과 ‘목표 달성도’를 비교해 검증해요.
      </p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>
          취소
        </Button>
        <Button onClick={() => void save()} disabled={!title.trim() || !action.trim()}>
          실험 시작
        </Button>
      </div>
    </div>
  )
}

function ExperimentCard({ exp }: { exp: Experiment }) {
  const logs = useLiveQuery(() => db.logs.toArray(), []) ?? []
  const result = evaluateExperiment(exp, logs)
  const [learning, setLearning] = useState(exp.learning ?? '')
  const close = async (verdict: ExperimentVerdict) => {
    await saveExperiment({ ...exp, status: 'done', verdict, learning: learning.trim() || undefined }, exp)
  }
  const finished = exp.endDate < todayISO()
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-slate-900">🧪 {exp.title}</p>
          <p className="text-xs text-slate-500">
            {formatShortDate(exp.startDate)} ~ {formatShortDate(exp.endDate)}
          </p>
        </div>
        {exp.status === 'done' ? (
          <Badge color={exp.verdict === 'better' ? 'emerald' : exp.verdict === 'worse' ? 'red' : 'amber'}>{exp.verdict ? VERDICT_LABEL[exp.verdict] : '완료'}</Badge>
        ) : (
          <Badge color="sky">{finished ? '검증할 차례' : '진행 중'}</Badge>
        )}
      </div>
      {exp.hypothesis ? <p className="mt-2 text-sm text-slate-700">가설: {exp.hypothesis}</p> : null}
      <p className="mt-1 text-sm text-slate-700">행동: {exp.action}</p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-lg bg-slate-50 p-2">
          <p className="text-slate-500">실천율</p>
          <p className="text-lg font-bold text-slate-900">{result.adherence ?? '-'}{result.adherence !== null ? '%' : ''}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-2">
          <p className="text-slate-500">달성도 전</p>
          <p className="text-lg font-bold text-slate-900">{result.goalBefore ?? '-'}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-2">
          <p className="text-slate-500">달성도 중</p>
          <p className="text-lg font-bold text-slate-900">{result.goalDuring ?? '-'}</p>
        </div>
      </div>
      {exp.status === 'running' ? (
        <div className="mt-3 space-y-2">
          {result.suggestedVerdict ? (
            <p className="text-xs text-slate-600">데이터로 본 결과: <b>{VERDICT_LABEL[result.suggestedVerdict]}</b></p>
          ) : (
            <p className="text-xs text-slate-500">기록에 ‘목표 달성도’를 체크하면 실험 전후를 비교해 드려요.</p>
          )}
          <Textarea rows={2} placeholder="배운 점 (예: 오른쪽은 잘 보는데 왼쪽은 잊는다)" value={learning} onChange={(event) => setLearning(event.target.value)} />
          <div className="flex flex-wrap gap-2">
            {(['better', 'same', 'worse'] as ExperimentVerdict[]).map((verdict) => (
              <Button key={verdict} size="sm" variant={verdict === result.suggestedVerdict ? 'primary' : 'secondary'} onClick={() => void close(verdict)}>
                {VERDICT_LABEL[verdict]}
              </Button>
            ))}
          </div>
        </div>
      ) : exp.learning ? (
        <p className="mt-3 rounded-lg bg-emerald-50 p-2 text-sm text-emerald-800">배운 점: {exp.learning}</p>
      ) : null}
    </Card>
  )
}

export function GrowthPage() {
  const logs = useLiveQuery(() => db.logs.toArray(), []) ?? []
  const experiments = useLiveQuery(() => db.experiments.orderBy('startDate').reverse().toArray(), []) ?? []
  const [creating, setCreating] = useState(false)
  const [range, setRange] = useState<4 | 12>(4)
  const habits = useLiveQuery(() => db.mindHabits.toArray(), []) ?? []
  const routines = useLiveQuery(() => db.mindsetRoutines.toArray(), []) ?? []
  const xp = totalXp(logs, experiments, mentalCount(habits, routines))
  const recap = weekRecap(logs, habits, startOfWeekISO())
  const delta = (now: number | null, prev: number | null) => (now === null || prev === null || now === prev ? null : now > prev ? '▲' : '▼')
  const level = levelFor(xp)
  const badges = badgesFor(logs, experiments)
  const pending = findPendingAction(logs)
  const cycles = closedCycles(logs)
  const doneRate = actionDoneRate(logs)
  const reflectionRate = logs.length ? Math.round((logs.filter(hasReflection).length / logs.length) * 100) : 0
  const recentChecks = logs.filter((log) => log.prevCheck).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5)

  return (
    <div>
      <PageHeader
        title="성장·분석"
        description="기록 → 회고 → 개선 → 검증. 나카무라 슌스케의 축구노트처럼 꾸준히 쌓아요."
      />

      <Card className="p-4">
        <div className="flex items-center gap-4">
          <span className="text-5xl" aria-hidden="true">{level.emoji}</span>
          <div className="flex-1">
            <p className="text-xs text-slate-500">레벨 {level.level}</p>
            <p className="text-lg font-bold text-slate-900">{level.title}</p>
            <div className="mt-2">
              <ProgressBar value={level.progress} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {xp} XP{level.next ? ` · 다음 단계 ‘${level.next.title}’까지 ${level.next.min - xp} XP` : ' · 최고 단계!'}
            </p>
          </div>
        </div>
      </Card>

      <Card className="mt-6 p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-slate-900">🗓️ 이번 주 리캡</p>
          {recap.bestWeek ? <Badge color="amber">🏆 개인 최고 주간 부하!</Badge> : null}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-2">
            <p className="text-[11px] text-slate-500">기록</p>
            <p className="text-lg font-bold">{recap.sessions}회</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-2">
            <p className="text-[11px] text-slate-500">부하 (지난주 대비)</p>
            <p className="text-lg font-bold">
              {recap.load.toLocaleString()}{' '}
              <span className={cx('text-xs', recap.load >= recap.prevLoad ? 'text-emerald-600' : 'text-slate-400')}>{delta(recap.load, recap.prevLoad)}</span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-2">
            <p className="text-[11px] text-slate-500">목표 달성도</p>
            <p className="text-lg font-bold">
              {recap.goalAvg ?? '-'} <span className="text-xs text-emerald-600">{delta(recap.goalAvg, recap.prevGoalAvg)}</span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-2">
            <p className="text-[11px] text-slate-500">멘탈 훈련한 날</p>
            <p className="text-lg font-bold">{recap.mentalDays}일</p>
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-600">
          {recap.checks > 0 ? `다음 행동을 ${recap.checks}번 완전히 실천했어요. 👏 ` : ''}
          {recap.sessions === 0 ? '이번 주 첫 기록으로 시작해 볼까요?' : recap.load >= recap.prevLoad ? '지난주보다 더 쌓고 있어요. 이 흐름 그대로!' : '조금 쉬어가는 주예요. 회복도 훈련이에요.'}
        </p>
      </Card>

      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PDCA_STEPS.map((item) => (
          <div key={item.key} className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
            <p className="text-2xl" aria-hidden="true">{item.emoji}</p>
            <p className="text-sm font-bold text-slate-900">{item.title}</p>
            <p className="text-xs text-slate-500">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="닫힌 PDCA 사이클" value={`${cycles}회`} hint="다음 행동을 다음 기록에서 검증" />
        <StatTile label="다음 행동 실천율" value={doneRate === null ? '-' : `${doneRate}%`} />
        <StatTile label="회고 작성률" value={`${reflectionRate}%`} />
        <StatTile label="완료한 개선 실험" value={`${experiments.filter((exp) => exp.status === 'done').length}개`} />
      </div>

      {pending ? (
        <Card className="mt-6 border-sky-200 bg-sky-50 p-4">
          <p className="text-xs font-semibold text-sky-700">다음 기록에서 검증할 행동</p>
          <p className="mt-1 font-medium text-slate-900">“{pending.action}”</p>
        </Card>
      ) : null}

      <Card className="mt-6">
        <CardHeader
          title="🧪 훈련 개선 실험 (ACT)"
          action={
            creating ? null : (
              <Button size="sm" onClick={() => setCreating(true)}>
                새 실험
              </Button>
            )
          }
        />
        {creating ? <ExperimentForm onDone={() => setCreating(false)} /> : null}
        <div className="grid gap-3 p-4 lg:grid-cols-2">
          {experiments.length === 0 && !creating ? (
            <p className="text-sm text-slate-500">회고에서 자주 나오는 ‘보완할 점’을 1~4주 실험으로 바꿔 보세요.</p>
          ) : null}
          {experiments.map((exp) => (
            <ExperimentCard key={exp.id} exp={exp} />
          ))}
        </div>
      </Card>

      <Card className="mt-6">
        <CardHeader title="✔️ 최근 검증 기록 (CHECK)" />
        <ul className="divide-y divide-slate-100">
          {recentChecks.length === 0 ? <li className="p-4 text-sm text-slate-500">아직 검증한 기록이 없어요. 기록에 ‘다음 행동’을 적어 보세요.</li> : null}
          {recentChecks.map((log) => (
            <li key={log.id} className="flex items-center justify-between gap-2 px-4 py-3 text-sm">
              <span className="text-slate-700">
                {formatShortDate(log.date)} · {log.prevCheck!.action}
              </span>
              <Badge color={log.prevCheck!.result === 'done' ? 'emerald' : log.prevCheck!.result === 'partly' ? 'amber' : 'red'}>
                {log.prevCheck!.result === 'done' ? '실천' : log.prevCheck!.result === 'partly' ? '일부' : '미실천'}
              </Badge>
            </li>
          ))}
        </ul>
      </Card>

      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">📊 훈련량·마인드 분석</h2>
          <div className="flex gap-2">
            <Button size="sm" variant={range === 4 ? 'primary' : 'secondary'} onClick={() => setRange(4)}>
              4주
            </Button>
            <Button size="sm" variant={range === 12 ? 'primary' : 'secondary'} onClick={() => setRange(12)}>
              12주
            </Button>
          </div>
        </div>
        <StatCharts logs={logs} range={range} />
      </div>

      <Card className="mt-6">
        <CardHeader title="🏅 배지" />
        <div className="grid grid-cols-3 gap-2 p-4 sm:grid-cols-5">
          {badges.map((badge) => (
            <div
              key={badge.id}
              title={badge.description}
              className={cx('rounded-xl border p-3 text-center', badge.earned ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-slate-50 opacity-50 grayscale')}
            >
              <p className="text-2xl" aria-hidden="true">{badge.emoji}</p>
              <p className="text-xs font-semibold text-slate-800">{badge.title}</p>
              <p className="mt-0.5 text-[10px] text-slate-500">{badge.description}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
