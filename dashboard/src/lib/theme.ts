export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'ad-dashboard-theme'

export function getStoredTheme(): Theme | null {
  if (typeof window === 'undefined') return null
  const stored = window.localStorage.getItem(STORAGE_KEY)
  return stored === 'light' || stored === 'dark' ? stored : null
}

export function getSystemTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function resolveTheme(theme: Theme | 'system' = 'system'): Theme {
  if (theme === 'system') return getStoredTheme() ?? getSystemTheme()
  return theme
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

export function persistTheme(theme: Theme): void {
  window.localStorage.setItem(STORAGE_KEY, theme)
}

export function initTheme(): Theme {
  const theme = resolveTheme('system')
  applyTheme(theme)
  return theme
}
