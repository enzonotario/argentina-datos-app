import type { SparkPoint } from '@/components/metrics/MetricSparkline'
import type { SeriesBundle } from '@/types/sociedad'
import { numericPoints, computeSeriesStats } from '@/services/sociedad'

/** Convert ratio series (0.079) to percentage points (7.9) for charts/tables. */
export function displayScale(bundle: SeriesBundle | undefined): number {
  return bundle?.meta.asRatio ? 100 : 1
}

export function sparkline(
  bundle: SeriesBundle | undefined,
  n = 24,
): SparkPoint[] | undefined {
  if (!bundle) return undefined
  const scale = displayScale(bundle)
  const vals = numericPoints(bundle.points)
    .map((p) => ({ date: p.date, value: p.value * scale }))
    .slice(-n)
  return vals.length > 0 ? vals : undefined
}

export function kpiFromBundle(bundle: SeriesBundle | undefined) {
  if (!bundle) {
    return {
      value: null as number | null,
      change: undefined as number | undefined,
      changePct: undefined as number | undefined,
      date: null as string | null,
    }
  }
  const scale = displayScale(bundle)
  const stats = computeSeriesStats(bundle.points)
  return {
    value: stats.last != null ? stats.last * scale : null,
    /** Absolute period-over-period delta in display units. */
    change: stats.delta != null ? stats.delta * scale : undefined,
    /** Percent period-over-period change (e.g. 1.8 for +1,8%). */
    changePct: stats.deltaPct != null ? stats.deltaPct * 100 : undefined,
    date: stats.lastDate,
  }
}
