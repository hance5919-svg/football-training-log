import { Link, useSearchParams } from 'react-router-dom'
import { Button, PageHeader } from '../components/ui'
import { LogsPage } from './Logs'
import { TacticsPage } from './Tactics'

export function MatchesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') === 'tactics' ? 'tactics' : 'logs'

  return (
    <div>
      <PageHeader
        title="경기 기록"
        description="경기 결과와 출전 내용, 경기별 전술 노트를 관리합니다."
        action={
          <Link to={activeTab === 'tactics' ? '/tactics/new' : '/matches/new'}>
            <Button>{activeTab === 'tactics' ? '새 전술 노트' : '새 경기 기록'}</Button>
          </Link>
        }
      />

      <div className="mb-6 flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setSearchParams({})}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'logs'
              ? 'bg-emerald-600 text-white'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          🏆 경기 기록
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'tactics' })}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'tactics'
              ? 'bg-emerald-600 text-white'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          📋 전술 노트
        </button>
      </div>

      {activeTab === 'tactics' ? <TacticsPage embedded /> : <LogsPage fixedKind="match" embedded />}
    </div>
  )
}
