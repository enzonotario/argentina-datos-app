import { isValid, parseISO } from 'date-fns'

export interface DatedValue {
  date: string
  value: number
}

/** Calendar quarter id, e.g. `2025-Q3`, using the local date of an ISO stamp. */
export function quarterId(iso: string): string | null {
  const date = parseISO(iso)
  if (!isValid(date)) return null
  const quarter = Math.floor(date.getMonth() / 3) + 1
  return `${date.getFullYear()}-Q${quarter}`
}

export function formatQuarterId(id: string): string {
  const match = /^(\d{4})-Q([1-4])$/.exec(id)
  if (!match) return id
  return `${match[2]}T ${match[1]}`
}

export function previousYearQuarter(id: string): string | null {
  const match = /^(\d{4})-Q([1-4])$/.exec(id)
  if (!match) return null
  return `${Number(match[1]) - 1}-Q${match[2]}`
}

/** Newest quarter present in every non-empty group. Null if any group is empty. */
export function sharedLatestQuarter(groups: DatedValue[][]): string | null {
  if (groups.length === 0) return null
  const sets = groups.map((points) => {
    const ids = new Set<string>()
    for (const point of points) {
      const id = quarterId(point.date)
      if (id) ids.add(id)
    }
    return ids
  })
  if (sets.some((ids) => ids.size === 0)) return null
  const [first, ...rest] = sets
  if (!first) return null
  const shared = [...first].filter((id) => rest.every((ids) => ids.has(id)))
  shared.sort()
  return shared.at(-1) ?? null
}

export function valueInQuarter(points: DatedValue[], id: string): DatedValue | null {
  let best: DatedValue | null = null
  for (const point of points) {
    if (quarterId(point.date) !== id) continue
    if (!best || point.date > best.date) best = point
  }
  return best
}
