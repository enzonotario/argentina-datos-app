import { subMonths, subYears, parseISO, isValid } from 'date-fns'
import type { ChartRange } from '@/types/economia'

export function rangeCutoff(range: ChartRange, now = new Date()): Date | null {
  switch (range) {
    case '1M':
      return subMonths(now, 1)
    case '6M':
      return subMonths(now, 6)
    case '1A':
      return subYears(now, 1)
    case '5A':
      return subYears(now, 5)
    case '10A':
      return subYears(now, 10)
    case 'MAX':
      return null
  }
}

export function filterByRange<T extends { fecha?: string; date?: string }>(
  points: T[],
  range: ChartRange,
  now = new Date(),
): T[] {
  const cutoff = rangeCutoff(range, now)
  if (!cutoff) return points
  const cut = cutoff.toISOString().slice(0, 10)
  return points.filter((p) => {
    const key = p.fecha ?? p.date
    return key != null && key >= cut
  })
}

export function parsePointDate(value: string): Date | null {
  try {
    const d = parseISO(value)
    return isValid(d) ? d : null
  } catch {
    return null
  }
}
