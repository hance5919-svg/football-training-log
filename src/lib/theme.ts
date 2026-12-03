export type ThemeId = 'ricotta' | 'raven' | 'butterscotch' | 'storm' | 'desert' | 'polar'

export interface ThemePalette {
  id: ThemeId
  name: string
  mainName: string
  main: string
  secondName: string
  second: string
  loudName: string
  loud: string
  onLoud: string
}

export const THEME_PALETTES: ThemePalette[] = [
  {
    id: 'ricotta',
    name: '팔레트 1 · 리코타 크림 베이스',
    mainName: 'Ricotta Cream',
    main: '#F0E8D8',
    secondName: 'Prussian Blue',
    second: '#1B3350',
    loudName: 'Lobster Red',
    loud: '#F03A2A',
    onLoud: '#FFFFFF',
  },
  {
    id: 'raven',
    name: '팔레트 2 · 레이븐 틸 다크',
    mainName: 'Raven Teal',
    main: '#16292B',
    secondName: 'Seagrass Grey',
    second: '#9FB3AB',
    loudName: 'Apricot Flare',
    loud: '#FF8A1F',
    onLoud: '#16292B',
  },
  {
    id: 'butterscotch',
    name: '팔레트 3 · 버터스카치 & 코발트',
    mainName: 'Butterscotch Gold',
    main: '#D9A23A',
    secondName: 'Graphite Ink',
    second: '#1E1F24',
    loudName: 'Hyper Cobalt',
    loud: '#2448FF',
    onLoud: '#FFFFFF',
  },
  {
    id: 'storm',
    name: '팔레트 4 · 스톰 그레이',
    mainName: 'Storm Grey',
    main: '#5A6068',
    secondName: 'Matte Black',
    second: '#1C1D20',
    loudName: 'Safety Orange',
    loud: '#FF5F00',
    onLoud: '#FFFFFF',
  },
  {
    id: 'desert',
    name: '팔레트 5 · 데저트 샌드',
    mainName: 'Desert Sand',
    main: '#D8C3A0',
    secondName: 'Olive Drab',
    second: '#5B5E3C',
    loudName: 'Signal Yellow',
    loud: '#FFD21F',
    onLoud: '#2B2D1B',
  },
  {
    id: 'polar',
    name: '팔레트 6 · 폴라 화이트',
    mainName: 'Polar White',
    main: '#F1F3F4',
    secondName: 'Glacier Blue',
    second: '#9CC6E0',
    loudName: 'Racing Red',
    loud: '#E4002B',
    onLoud: '#FFFFFF',
  },
]

const STORAGE_KEY = 'ftl-theme'

export function isThemeId(value: unknown): value is ThemeId {
  return (
    value === 'ricotta' ||
    value === 'raven' ||
    value === 'butterscotch' ||
    value === 'storm' ||
    value === 'desert' ||
    value === 'polar'
  )
}

export function getThemePalette(id?: ThemeId | string | null): ThemePalette {
  return THEME_PALETTES.find((item) => item.id === id) ?? THEME_PALETTES[0]
}

export function getStoredThemeId(): ThemeId {
  if (typeof window === 'undefined') return 'ricotta'
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return isThemeId(raw) ? raw : 'ricotta'
  } catch {
    return 'ricotta'
  }
}

export function applyTheme(id: ThemeId): ThemePalette {
  const palette = getThemePalette(id)
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', palette.id)
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, palette.id)
    } catch {
      // ignore storage errors
    }
    try {
      window.dispatchEvent(new CustomEvent('ftl-theme-change', { detail: palette.id }))
    } catch {
      // ignore on very old webviews
    }
  }
  return palette
}
