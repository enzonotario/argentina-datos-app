import { subMonths, subYears } from 'date-fns'
import type { SeriesStats } from '@/types/economia'
import { parsePointDate } from '@/features/economia/lib/range'

export interface DatedValue {
  date: string
  value: number
}

function findNear(
  points: DatedValue[],
  target: Date,
): DatedValue | null {
  if (points.length === 0) return null
  const targetKey = target.toISOString().slice(0, 10)
  let best: DatedValue | null = null
  for (const p of points) {
    if (p.date <= targetKey) best = p
    else break
  }
  return best ?? points[0] ?? null
}

export function computeSeriesStats(points: DatedValue[], now = new Date()): SeriesStats {
  if (points.length === 0) {
    return { last: null, lastDate: null, delta1M: null, delta1A: null, min: null, max: null }
  }

  const last = points[points.length - 1]!
  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)

  const ref1M = findNear(points, subMonths(now, 1))
  const ref1A = findNear(points, subYears(now, 1))

  return {
    last: last.value,
    lastDate: last.date,
    delta1M: ref1M ? last.value - ref1M.value : null,
    delta1A: ref1A ? last.value - ref1A.value : null,
    min,
    max,
  }
}

export function toDatedValues(
  points: Array<{ fecha?: string; date?: string; valor?: number; value?: number | null }>,
): DatedValue[] {
  const out: DatedValue[] = []
  for (const p of points) {
    const date = p.fecha ?? p.date
    const value = p.valor ?? p.value
    if (date == null || value == null || !Number.isFinite(value)) continue
    if (!parsePointDate(date)) continue
    out.push({ date, value })
  }
  return out
}
