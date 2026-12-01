import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { StatCharts } from '../components/StatCharts'
import { Button, PageHeader } from '../components/ui'

export function AnalyticsPage() {
  const logs = useLiveQuery(() => db.logs.toArray(), [])
  const [range, setRange] = useState<4 | 12>(4)
  const allLogs = logs ?? []

  return (
    <div>
      <PageHeader
        title="분석"
        description="훈련 부하와 마인드 변화를 확인합니다."
        action={
          <div className="flex gap-2">
            <Button variant={range === 4 ? 'primary' : 'secondary'} onClick={() => setRange(4)}>
              4주
            </Button>
            <Button variant={range === 12 ? 'primary' : 'secondary'} onClick={() => setRange(12)}>
              12주
            </Button>
          </div>
        }
      />
      <StatCharts logs={allLogs} range={range} />
    </div>
  )
}
