import { subMonths, subYears } from 'date-fns'
import { parsePointDate } from '@/features/sociedad/lib/range'

export interface DatedValue {
  date: string
  value: number
}

export interface DetailStats {
  last: number | null
  lastDate: string | null
  delta1M: number | null
  delta1A: number | null
  min: number | null
  max: number | null
}

function findNear(points: DatedValue[], target: Date): DatedValue | null {
  if (points.length === 0) return null
  const targetKey = target.toISOString().slice(0, 10)
  let best: DatedValue | null = null
  for (const p of points) {
    if (p.date <= targetKey) best = p
    else break
  }
  return best ?? points[0] ?? null
}

export function computeDetailStats(points: DatedValue[], now = new Date()): DetailStats {
  if (points.length === 0) {
    return { last: null, lastDate: null, delta1M: null, delta1A: null, min: null, max: null }
  }
  const last = points[points.length - 1]!
  const values = points.map((p) => p.value)
  const ref1M = findNear(points, subMonths(now, 1))
  const ref1A = findNear(points, subYears(now, 1))
  return {
    last: last.value,
    lastDate: last.date,
    delta1M: ref1M ? last.value - ref1M.value : null,
    delta1A: ref1A ? last.value - ref1A.value : null,
    min: Math.min(...values),
    max: Math.max(...values),
  }
}

export function toDatedValues(
  points: Array<{ date: string; value: number | null }>,
  { scale = 1 }: { scale?: number } = {},
): DatedValue[] {
  const out: DatedValue[] = []
  for (const p of points) {
    if (p.value == null || !Number.isFinite(p.value)) continue
    if (!parsePointDate(p.date)) continue
    out.push({ date: p.date, value: p.value * scale })
  }
  return out
}
