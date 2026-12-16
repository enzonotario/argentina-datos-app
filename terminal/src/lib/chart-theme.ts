import { useEffect, useMemo, useState } from 'react'

/**
 * Resolve a CSS color (including `oklch(...)`, `color-mix`, vars) to an
 * ECharts-safe rgb()/rgba() string. ECharts cannot parse oklch.
 * Uses a 1×1 canvas paint — modern Chrome may keep oklch in getComputedStyle.
 */
export function resolveCssColor(input: string, fallback = '#888888'): string {
  const raw = input.trim()
  if (!raw) return fallback
  if (typeof document === 'undefined') {
    return raw.startsWith('oklch') || raw.startsWith('color') ? fallback : raw
  }
  // Already a classic absolute color — pass through.
  if (raw.startsWith('#') || raw.startsWith('rgb(') || raw.startsWith('rgba(')) {
    return raw
  }

  try {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return fallback
    ctx.fillStyle = '#000000'
    ctx.fillStyle = raw
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    if (a === 0) return fallback
    return a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${a / 255})`
  } catch {
    return fallback
  }
}

/** Read a CSS custom property and convert it to an ECharts-parseable color. */
export function readThemeColor(varName: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
  if (!value) return fallback
  return resolveCssColor(value, fallback)
}

export interface ChartThemeTokens {
  foreground: string
  muted: string
  border: string
  popover: string
  chart1: string
  chart2: string
  chart3: string
  chart4: string
  chart5: string
  positive: string
  negative: string
  /** Bumps when `html` class (theme) changes. */
  tick: number
}

export function getChartThemeTokens(tick = 0): ChartThemeTokens {
  return {
    foreground: readThemeColor('--foreground', '#222222'),
    muted: readThemeColor('--muted-foreground', '#888888'),
    border: readThemeColor('--border', '#dddddd'),
    popover: readThemeColor('--popover', '#ffffff'),
    chart1: readThemeColor('--chart-1', '#3b6ef5'),
    chart2: readThemeColor('--chart-2', '#2f9e44'),
    chart3: readThemeColor('--chart-3', '#e67700'),
    chart4: readThemeColor('--chart-4', '#e03131'),
    chart5: readThemeColor('--chart-5', '#9c36b5'),
    positive: readThemeColor('--positive', '#2f9e44'),
    negative: readThemeColor('--negative', '#e03131'),
    tick,
  }
}

/** Subscribe to light/dark class toggles and return resolved chart colors. */
export function useChartThemeTokens(): ChartThemeTokens {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const observer = new MutationObserver(() => setTick((t) => t + 1))
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
    return () => observer.disconnect()
  }, [])

  return useMemo(() => getChartThemeTokens(tick), [tick])
}
