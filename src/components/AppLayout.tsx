import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { isEphemeralStorage } from '~dexie-options'
import { ensureSeedData } from '../db/seed'
import { cx } from '../lib/utils'

const NAV_ITEMS = [
  { to: '/', label: '홈', icon: '🏠' },
  { to: '/quick', label: '30초 기록', icon: '⚡' },
  { to: '/growth', label: '성장', icon: '🔁' },
  { to: '/compare', label: '비교', icon: '🏆' },
  { to: '/logs', label: '기록', icon: '📝' },
  { to: '/tactics', label: '전술 노트', icon: '📋' },
  { to: '/mindset', label: '마인드셋', icon: '🧠' },
  { to: '/analytics', label: '분석', icon: '📊' },
  { to: '/coach', label: '코치', icon: '🧑‍🏫' },
  { to: '/settings', label: '설정', icon: '⚙️' },
]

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
  const location = useLocation()
  const role = useLiveQuery(async () => (await db.profile.get('me'))?.role, [])
  // 코치는 코치 메뉴를 앞에, 선수는 기록·성장 메뉴를 앞에
  const navItems = role === 'coach' ? [NAV_ITEMS[0], NAV_ITEMS.find((item) => item.to === '/coach')!, ...NAV_ITEMS.filter((item) => item.to !== '/' && item.to !== '/coach')] : NAV_ITEMS
  const showFab = role !== 'coach' && location.pathname !== '/quick' && !location.pathname.startsWith('/logs/')

  return (
    <div className="min-h-screen bg-[#f2f1ee]">
      <header className="sticky top-0 z-20 bg-[#121214] shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-[#f2f1ee]">90+ 훈련일지</span>
              <span className="hidden text-xs text-[#f2f1ee]/50 sm:inline">훈련 · 경기 · 전술 · 마인드</span>
            </div>
            {online ? (
              <span aria-hidden="true" className="text-xs font-bold tracking-widest text-[#ff8a1c]">90+</span>
            ) : (
              <span role="status" className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-[#f2f1ee]">
                오프라인 · 기기에 저장 중
              </span>
            )}
          </div>
          <nav
            aria-label="주 메뉴"
            className="-mx-4 mt-2 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className="flex gap-1 whitespace-nowrap">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cx(
                      'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-[#ff8a1c] font-semibold text-[#121214]'
                        : 'text-[#f2f1ee]/70 hover:bg-white/10 hover:text-[#f2f1ee]',
                    )
                  }
                >
                  <span aria-hidden="true">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        </div>
      </header>

      {isEphemeralStorage ? (
        <div role="status" className="bg-amber-100 px-4 py-2 text-center text-xs text-amber-900">
          미리보기 모드예요. 이 화면에서는 기록이 저장되지 않고 새로고침하면 사라져요. 실제로 쓰려면 설치용 주소로 열어 주세요.
        </div>
      ) : null}

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-8">{children}</main>

      {showFab ? (
        <Link
          to="/quick"
          aria-label="30초 기록 시작"
          className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full bg-[#ff8a1c] px-5 py-3 text-sm font-bold text-[#121214] shadow-lg shadow-orange-500/30 transition-transform active:scale-95"
        >
          ⚡ 30초 기록
        </Link>
      ) : null}
    </div>
  )
}
