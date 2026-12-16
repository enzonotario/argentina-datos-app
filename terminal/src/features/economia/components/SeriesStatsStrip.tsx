import type { SeriesStats } from '@/types/economia'
import { formatNumber, formatDate } from '@/lib/format'

interface SeriesStatsStripProps {
  stats: SeriesStats
  unit?: string
  /** Format deltas as percent points when series is already %. */
  deltaAsAbsolute?: boolean
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-panel border-border rounded-sm border px-2.5 py-2">
      <div className="text-muted-foreground font-mono text-[10px] tracking-wider uppercase">
        {label}
      </div>
      <div className="font-mono text-sm tabular-nums">{value}</div>
    </div>
  )
}

export function SeriesStatsStrip({
  stats,
  unit,
  deltaAsAbsolute = true,
}: SeriesStatsStripProps) {
  const fmt = (v: number | null) =>
    v == null ? '—' : `${formatNumber(v)}${unit ? ` ${unit}` : ''}`
  const fmtDelta = (v: number | null) => {
    if (v == null) return '—'
    const sign = v > 0 ? '+' : ''
    return `${sign}${formatNumber(v)}${deltaAsAbsolute && unit ? ` ${unit}` : ''}`
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
      <Stat label="Último" value={fmt(stats.last)} />
      <Stat
        label="Fecha"
        value={stats.lastDate ? formatDate(stats.lastDate) : '—'}
      />
      <Stat label="Δ 1M" value={fmtDelta(stats.delta1M)} />
      <Stat label="Δ 1A" value={fmtDelta(stats.delta1A)} />
      <Stat label="Mín" value={fmt(stats.min)} />
      <Stat label="Máx" value={fmt(stats.max)} />
    </div>
  )
}
