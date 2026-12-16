import { parseISO, isValid } from 'date-fns'
import type { SparkPoint } from '@/components/metrics/MetricSparkline'
import type { SerieGobArPoint } from '@/types/economia'

export function spark(points: SparkPoint[], n = 24): SparkPoint[] {
  return points.slice(-n)
}

/** Absolute or percent change between last two finite values. */
export function lastChange(
  values: number[],
  mode: 'delta' | 'pct' = 'pct',
): number | undefined {
  if (values.length < 2) return undefined
  const curr = values[values.length - 1]!
  const prev = values[values.length - 2]!
  if (!Number.isFinite(curr) || !Number.isFinite(prev)) return undefined
  if (mode === 'delta') return curr - prev
  if (prev === 0) return undefined
  return ((curr - prev) / Math.abs(prev)) * 100
}

export { emaeYoySeries } from '@/services/economia'

export function lastEmaePoint(points: SerieGobArPoint[]): {
  date: string
  value: number
} | null {
  for (let i = points.length - 1; i >= 0; i--) {
    const p = points[i]
    if (p?.value != null && Number.isFinite(p.value)) {
      return { date: p.date, value: p.value }
    }
  }
  return null
}

/** Newest timestamp among candidate ISO / date strings (invalid skipped). */
export function newestTimestamp(candidates: Array<string | Date | null | undefined>): Date | null {
  let best: Date | null = null
  for (const c of candidates) {
    if (c == null) continue
    const d = typeof c === 'string' ? safeParse(c) : c
    if (!d || !isValid(d)) continue
    if (!best || d.getTime() > best.getTime()) best = d
  }
  return best
}

function safeParse(value: string): Date | null {
  try {
    // Date-only → treat as UTC noon to avoid TZ day shifts when comparing
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return parseISO(`${value}T12:00:00`)
    }
    const d = parseISO(value)
    return isValid(d) ? d : null
  } catch {
    return null
  }
}

/** Format instant in Argentina (ART) for the overview header strip. */
export function formatArtDateTime(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value
  if (!isValid(d)) return '—'
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d)
}
