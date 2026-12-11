import { useEffect, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { ensureSeedData } from '../db/seed'
import { applyTheme, isThemeId } from '../lib/theme'
import { cx } from '../lib/utils'

const NAV_ITEMS = [
  { to: '/', label: '대시보드', icon: '🏠' },
  { to: '/training', label: '훈련 기록', icon: '⚽' },
  { to: '/matches', label: '경기 기록', icon: '🏆' },
  { to: '/tactics', label: '전술 노트', icon: '📋' },
  { to: '/mindset', label: '마인드셋', icon: '🧠' },
  { to: '/analytics', label: '분석', icon: '📊' },
  { to: '/settings', label: '설정', icon: '⚙️' },
]

export function AppLayout({ children }: { children: ReactNode }) {
  const profile = useLiveQuery(() => db.profile.get('me'), [])

  useEffect(() => {
    void ensureSeedData()
  }, [])

  useEffect(() => {
    if (profile?.theme && isThemeId(profile.theme)) {
      applyTheme(profile.theme)
    }
  }, [profile?.theme])

  return (
    <div className="min-h-screen bg-[#f2f1ee]">
      <header className="sticky top-0 z-20 bg-[#121214] shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-[#f2f1ee]">90+ 훈련일지</span>
              <span className="hidden text-xs text-[#f2f1ee]/50 sm:inline">훈련 · 경기 · 전술 · 마인드</span>
            </div>
            <span aria-hidden="true" className="text-xs font-bold tracking-widest text-[#ff8a1c]">90+ v1.2</span>
          </div>
          <nav
            aria-label="주 메뉴"
            className="-mx-4 mt-2 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className="flex gap-1 whitespace-nowrap">
              {NAV_ITEMS.map((item) => (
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

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">{children}</main>
    </div>
  )
}
