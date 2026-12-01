import { useEffect, useRef, useState } from 'react'
import type { LogEntry, WeeklyReview } from '../db/types'
import { formatShortDate } from '../lib/date'
import { saveWeeklyReview } from '../lib/repo'
import { Button, Card, CardHeader, Label, Textarea } from './ui'

interface WeeklyReviewFormProps {
  weekStart: string
  existing?: WeeklyReview
  logs?: LogEntry[]
}

function bullet(log: LogEntry, text?: string): string {
  const content = text?.trim()
  if (!content) return ''
  const label = log.title ?? (log.kind === 'match' ? '경기' : '훈련')
  return `· ${formatShortDate(log.date)} ${label} — ${content}`
}

function autoDraft(logs: LogEntry[] | undefined) {
  const sorted = [...(logs ?? [])].sort((a, b) => (a.date < b.date ? -1 : 1))
  const join = (items: string[]) => items.filter(Boolean).join('\n')
  return {
    wins: join(sorted.map((log) => bullet(log, log.strengths))),
    improvements: join(sorted.map((log) => bullet(log, log.improvements))),
    nextFocus: join(sorted.map((log) => bullet(log, log.nextAction))),
  }
}

export function WeeklyReviewForm({ weekStart, existing, logs }: WeeklyReviewFormProps) {
  const [wins, setWins] = useState(existing?.wins ?? '')
  const [improvements, setImprovements] = useState(existing?.improvements ?? '')
  const [nextFocus, setNextFocus] = useState(existing?.nextFocus ?? '')
  const [mindPlan, setMindPlan] = useState(existing?.mindPlan ?? '')
  const [saving, setSaving] = useState(false)
  const touchedRef = useRef(false)

  useEffect(() => {
    if (touchedRef.current) return
    if (existing) {
      setWins(existing.wins)
      setImprovements(existing.improvements)
      setNextFocus(existing.nextFocus)
      setMindPlan(existing.mindPlan)
      return
    }
    const draft = autoDraft(logs)
    setWins(draft.wins)
    setImprovements(draft.improvements)
    setNextFocus(draft.nextFocus)
  }, [existing, logs])

  const fillFromLogs = () => {
    const draft = autoDraft(logs)
    setWins(draft.wins)
    setImprovements(draft.improvements)
    setNextFocus(draft.nextFocus)
  }

  const save = async () => {
    setSaving(true)
    await saveWeeklyReview(
      {
        weekStart,
        wins: wins.trim(),
        improvements: improvements.trim(),
        nextFocus: nextFocus.trim(),
        mindPlan: mindPlan.trim(),
      },
      existing,
    )
    setSaving(false)
  }

  return (
    <Card>
      <CardHeader
        title="이번 주 회고"
        action={
          <Button type="button" size="sm" variant="secondary" onClick={fillFromLogs}>
            일지에서 다시 채우기
          </Button>
        }
      />
      <div className="space-y-4 p-4">
        <p className="text-xs text-slate-500">
          잘한 점 · 아쉬운 점 · 다음 주 집중은 이번 주 작성된 일지에서 자동으로 모아집니다. 자유롭게 수정하세요.
        </p>
        <div>
          <Label htmlFor="wins">잘한 점</Label>
          <Textarea
            id="wins"
            rows={3}
            value={wins}
            onChange={(event) => {
              touchedRef.current = true
              setWins(event.target.value)
            }}
          />
        </div>
        <div>
          <Label htmlFor="improvements">아쉬운 점</Label>
          <Textarea
            id="improvements"
            rows={3}
            value={improvements}
            onChange={(event) => {
              touchedRef.current = true
              setImprovements(event.target.value)
            }}
          />
        </div>
        <div>
          <Label htmlFor="nextFocus">다음 주 집중</Label>
          <Textarea
            id="nextFocus"
            rows={3}
            value={nextFocus}
            onChange={(event) => {
              touchedRef.current = true
              setNextFocus(event.target.value)
            }}
          />
        </div>
        <div>
          <Label htmlFor="mindPlan">마인드 계획</Label>
          <Textarea
            id="mindPlan"
            rows={2}
            placeholder="예) 경기 전 호흡 루틴 매번 실행"
            value={mindPlan}
            onChange={(event) => {
              touchedRef.current = true
              setMindPlan(event.target.value)
            }}
          />
        </div>
        <div className="flex justify-end">
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? '저장 중...' : '회고 저장'}
          </Button>
        </div>
      </div>
    </Card>
  )
}
