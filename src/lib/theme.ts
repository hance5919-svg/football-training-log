export type ThemeId = 'amber' | 'violet' | 'mint' | 'crimson' | 'lime'

export interface ThemePalette {
  id: ThemeId
  name: string
  main: string
  mainSurface: string
  second: string
  loud: string
  loudHover: string
  loudSoft: string
  loudText: string
  onLoud: string
}

export const THEME_PALETTES: ThemePalette[] = [
  {
    id: 'amber',
    name: '오렌지 앰버 (기본)',
    main: '#F2F1EE',
    mainSurface: '#FBFAF8',
    second: '#121214',
    loud: '#FF8A1C',
    loudHover: '#E67300',
    loudSoft: '#FFF6ED',
    loudText: '#C46100',
    onLoud: '#121214',
  },
  {
    id: 'violet',
    name: '일렉트릭 바이올렛',
    main: '#F1EFF8',
    mainSurface: '#F9F8FD',
    second: '#18132E',
    loud: '#7B4DFF',
    loudHover: '#6538EB',
    loudSoft: '#F3EEFF',
    loudText: '#5B30D9',
    onLoud: '#FFFFFF',
  },
  {
    id: 'mint',
    name: '네온 민트',
    main: '#EDF6F3',
    mainSurface: '#F7FCFA',
    second: '#0D1F1C',
    loud: '#22E3A2',
    loudHover: '#16C78C',
    loudSoft: '#EAFCF5',
    loudText: '#0E8F64',
    onLoud: '#0D1F1C',
  },
  {
    id: 'crimson',
    name: '크림슨 로즈',
    main: '#F7EFF2',
    mainSurface: '#FDF9FA',
    second: '#1F1117',
    loud: '#F22462',
    loudHover: '#D61750',
    loudSoft: '#FFEBF1',
    loudText: '#C41449',
    onLoud: '#FFFFFF',
  },
  {
    id: 'lime',
    name: '볼트 라임',
    main: '#F2F4EC',
    mainSurface: '#FAFCF6',
    second: '#141811',
    loud: '#E8FF3A',
    loudHover: '#D4EB21',
    loudSoft: '#FAFFDB',
    loudText: '#6A7800',
    onLoud: '#141811',
  },
]

const STORAGE_KEY = 'ftl-theme'

export function isThemeId(value: unknown): value is ThemeId {
  return value === 'amber' || value === 'violet' || value === 'mint' || value === 'crimson' || value === 'lime'
}

export function getThemePalette(id?: ThemeId | string | null): ThemePalette {
  return THEME_PALETTES.find((item) => item.id === id) ?? THEME_PALETTES[0]
}

export function getStoredThemeId(): ThemeId {
  if (typeof window === 'undefined') return 'amber'
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return isThemeId(raw) ? raw : 'amber'
  } catch {
    return 'amber'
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
