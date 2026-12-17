import type { ReactNode } from 'react'
import { MetricCard } from '@/components/metrics/MetricCard'
import { useResolvedPanelKey } from '@/features/embed/PanelKeyContext'
import type { SparkPoint } from '@/components/metrics/MetricSparkline'
import type { MetricFormat } from '@/components/metrics/MetricValue'
import type { PanelSource } from '@/components/panels/DashboardPanel'
import { Skeleton } from '@/components/ui/skeleton'
import { isDataStale } from '@/lib/format'

interface KpiSlotProps {
  label: string
  loading?: boolean
  error?: boolean
  empty?: boolean
  value?: number
  format?: MetricFormat
  currency?: string
  unit?: string
  change?: number
  changeAsPercent?: boolean
  changeAsRatio?: boolean
  changePoints?: number
  changeInvert?: boolean
  sparkline?: SparkPoint[]
  footer?: ReactNode
  footerTitle?: string
  sources?: PanelSource[]
  /** ISO date of the latest observation — marks card stale if older than ~90 days. */
  asOf?: string | null
  /** Force stale/discontinuada styling. */
  stale?: boolean
  panelKey?: string
}

const shell =
  'bg-panel border-border flex h-full min-h-0 flex-col gap-1.5 overflow-hidden rounded-sm border p-2.5'

export function KpiSlot({
  label,
  loading,
  error,
  empty,
  value,
  format = 'number',
  currency,
  unit,
  change,
  changeAsPercent = true,
  changeAsRatio = false,
  changePoints,
  changeInvert,
  sparkline,
  footer,
  footerTitle,
  sources,
  asOf,
  stale,
  panelKey,
}: KpiSlotProps) {
  const resolvedKey = useResolvedPanelKey(panelKey, label)
  const staleResolved = stale ?? isDataStale(asOf)
  if (loading) {
    return (
      <div className={shell} data-panel-key={resolvedKey}>
        <div
          className="text-muted-foreground truncate font-mono text-[10px] tracking-wider uppercase"
          title={label}
        >
          {label}
        </div>
        <Skeleton className="h-7 w-20" />
        <Skeleton className="mt-auto h-3 w-full" />
      </div>
    )
  }

  if (error) {
    return (
      <div className={shell} data-panel-key={resolvedKey}>
        <div
          className="text-muted-foreground truncate font-mono text-[10px] tracking-wider uppercase"
          title={label}
        >
          {label}
        </div>
        <p className="text-destructive truncate font-mono text-[11px]">Error al cargar</p>
      </div>
    )
  }

  if (empty || value == null || !Number.isFinite(value)) {
    return (
      <div className={shell} data-panel-key={resolvedKey}>
        <div
          className="text-muted-foreground truncate font-mono text-[10px] tracking-wider uppercase"
          title={label}
        >
          {label}
        </div>
        <p className="text-muted-foreground truncate font-mono text-[11px]">Sin datos</p>
      </div>
    )
  }

  return (
    <MetricCard
      label={label}
      value={value}
      format={format}
      currency={currency}
      unit={unit}
      change={change}
      changeAsPercent={changeAsPercent}
      changeAsRatio={changeAsRatio}
      changePoints={changePoints}
      changeInvert={changeInvert}
      sparkline={sparkline}
      footer={footer}
      footerTitle={footerTitle}
      sources={sources}
      stale={staleResolved}
      panelKey={panelKey}
    />
  )
}
