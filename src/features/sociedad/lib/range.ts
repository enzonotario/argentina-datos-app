import { subMonths, subYears, parseISO, isValid } from 'date-fns'

export type ChartRange = '1M' | '6M' | '1A' | '5A' | '10A' | 'MAX'

export const CHART_RANGES: { id: ChartRange; label: string }[] = [
  { id: '1M', label: '1M' },
  { id: '6M', label: '6M' },
  { id: '1A', label: '1A' },
  { id: '5A', label: '5A' },
  { id: '10A', label: '10A' },
  { id: 'MAX', label: 'MAX' },
]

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

export function filterByRange<T extends { date: string }>(
  points: T[],
  range: ChartRange,
  now = new Date(),
): T[] {
  const cutoff = rangeCutoff(range, now)
  if (!cutoff) return points
  const cut = cutoff.toISOString().slice(0, 10)
  return points.filter((p) => p.date >= cut)
}

export function parsePointDate(value: string): Date | null {
  try {
    const d = parseISO(value)
    return isValid(d) ? d : null
  } catch {
    return null
  }
}
