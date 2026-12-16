/**
 * Absolute change implied by a current value and its percent change vs. the
 * previous observation: value - value / (1 + pct / 100).
 */
export function absoluteChangeFromPercent(
  value: number | null | undefined,
  percent: number | null | undefined,
): number | undefined {
  if (typeof value !== 'number' || typeof percent !== 'number') return undefined
  const base = 1 + percent / 100
  if (!Number.isFinite(value) || !Number.isFinite(base) || base === 0) return undefined
  return value - value / base
}
