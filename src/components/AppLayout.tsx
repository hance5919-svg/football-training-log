import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { isEphemeralStorage } from '~dexie-options'
import { ensureSeedData } from '../db/seed'
import { cx } from '../lib/utils'

/**
 * 메뉴는 하단 탭 4개: 홈(대시보드) · 기록 · 성장 · 노트.
 * 기록 = ⚡30초 기록·자세히 쓰기·기록 목록, 성장 = PDCA 사이클+분석(한 화면)·비교, 노트 = 전술·마인드.
 * 코치 화면은 사용자 유형이 '코치'일 때만, 설정은 상단 톱니로.
 */
interface Tab {
  to: string
  label: string
  icon: string
  match: string[]
  primary?: boolean
}

const PLAYER_TABS: Tab[] = [
  { to: '/', label: '홈', icon: '🏠', match: ['/'] },
  { to: '/quick', label: '기록', icon: '📝', match: ['/quick', '/logs'] },
  { to: '/growth', label: '성장', icon: '📈', match: ['/growth', '/compare', '/analytics'] },
  { to: '/tactics', label: '노트', icon: '📋', match: ['/tactics', '/mindset'] },
]

const COACH_TABS: Tab[] = [
  { to: '/coach', label: '팀', icon: '🧑‍🏫', match: ['/coach', '/'] },
  { to: '/tactics', label: '노트', icon: '📋', match: ['/tactics', '/mindset'] },
  { to: '/settings', label: '설정', icon: '⚙️', match: ['/settings'] },
]

const SUB_TABS: Array<{ match: string[]; items: Array<{ to: string; label: string; exact?: boolean }> }> = [
  {
    match: ['/quick', '/logs'],
    items: [
      { to: '/quick', label: '⚡ 30초 기록' },
      { to: '/logs/new', label: '자세히 쓰기' },
      { to: '/logs', label: '기록 목록', exact: true },
    ],
  },
  {
    match: ['/growth', '/compare', '/analytics'],
    items: [
      { to: '/growth', label: '성장·분석' },
      { to: '/compare', label: '비교' },
    ],
  },
  {
    match: ['/tactics', '/mindset'],
    items: [
      { to: '/tactics', label: '전술' },
      { to: '/mindset', label: '마인드' },
    ],
  },
]

function matches(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => (prefix === '/' ? pathname === '/' : pathname === prefix || pathname.startsWith(`${prefix}/`)))
}

function useOnline(): boolean {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}

export function AppLayout({ children }: { children: ReactNode }) {
  useEffect(() => {
    void ensureSeedData()
  }, [])
  const online = useOnline()
  const { pathname } = useLocation()
  const role = useLiveQuery(async () => (await db.profile.get('me'))?.role, [])
  const tabs = role === 'coach' ? COACH_TABS : PLAYER_TABS
  const sub = SUB_TABS.find((group) => matches(pathname, group.match))
  const navigate = useNavigate()
  // 코치의 첫 화면은 팀 화면
  useEffect(() => {
    if (role === 'coach' && pathname === '/') void navigate('/coach', { replace: true })
  }, [role, pathname, navigate])

  return (
    <div className="min-h-screen bg-[#f2f1ee]">
      <header className="sticky top-0 z-20 bg-[#121214] shadow-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
          <Link to={role === 'coach' ? '/coach' : '/'} className="text-base font-bold text-[#f2f1ee]">
            90+ 훈련일지
          </Link>
          <div className="flex items-center gap-2">
            {online ? null : (
              <span role="status" className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-[#f2f1ee]">
                오프라인 · 기기에 저장 중
              </span>
            )}
            {role === 'coach' ? null : (
              <Link to="/settings" aria-label="설정" className="rounded-lg p-1.5 text-lg leading-none text-[#f2f1ee]/80 hover:bg-white/10">
                ⚙️
              </Link>
            )}
          </div>
        </div>
        {sub ? (
          <nav aria-label="하위 메뉴" className="mx-auto flex max-w-5xl gap-1 overflow-x-auto whitespace-nowrap px-4 pb-2">
            {sub.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                className={({ isActive }) =>
                  cx(
                    'rounded-full px-3 py-1 text-sm font-medium',
                    isActive ? 'bg-[#ff8a1c] font-semibold text-[#121214]' : 'text-[#f2f1ee]/70 hover:bg-white/10',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        ) : null}
      </header>

      {isEphemeralStorage ? (
        <div role="status" className="bg-amber-100 px-4 py-2 text-center text-xs text-amber-900">
          미리보기 모드예요. 이 화면에서는 기록이 저장되지 않고 새로고침하면 사라져요. 실제로 쓰려면 설치용 주소로 열어 주세요.
        </div>
      ) : null}

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6">{children}</main>

      <nav aria-label="주 메뉴" className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-end justify-around px-2">
          {tabs.map((tab) => {
            const active = matches(pathname, tab.match)
            if (tab.primary) {
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  aria-label={tab.label}
                  aria-current={active ? 'page' : undefined}
                  className="-mt-5 mb-1 flex flex-col items-center"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#ff8a1c] text-2xl shadow-lg shadow-orange-500/30 ring-4 ring-white transition-transform active:scale-95">
                    {tab.icon}
                  </span>
                  <span className="mt-0.5 text-[11px] font-bold text-slate-900">{tab.label}</span>
                </Link>
              )
            }
            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-current={active ? 'page' : undefined}
                className={cx('flex min-w-14 flex-col items-center py-2 text-[11px] font-medium', active ? 'text-slate-900' : 'text-slate-400')}
              >
                <span aria-hidden="true" className={cx('text-xl', active ? '' : 'opacity-60 grayscale')}>
                  {tab.icon}
                </span>
                {tab.label}
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
