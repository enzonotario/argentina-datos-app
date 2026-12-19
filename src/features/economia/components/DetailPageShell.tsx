import type { ReactNode } from 'react'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { DownloadCsvButton } from '@/features/economia/components/DownloadCsvButton'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { SeriesStatsStrip } from '@/features/economia/components/SeriesStatsStrip'
import type { ChartRange, DataSourceMeta, SeriesStats } from '@/types/economia'
import { CHART_RANGES } from '@/types/economia'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { DashboardPanel, type PanelSource } from '@/components/panels/DashboardPanel'
import { HistorialDialog } from '@/components/panels/HistorialDialog'

interface DetailPageShellProps {
  title: string
  description?: string
  range?: ChartRange
  onRangeChange?: (range: ChartRange) => void
  showRange?: boolean
  /** Override range tabs (e.g. inflation 1A/5A/10A/MAX). */
  rangeTabs?: { id: ChartRange; label: string }[]
  stats?: SeriesStats
  statsUnit?: string
  meta: DataSourceMeta
  /** Extra source badges (e.g. live + history). Falls back to meta.agency. */
  sources?: PanelSource[]
  updatedAtLabel?: string
  updatedAtShowTime?: boolean
  updatedAtPattern?: string
  csvFilename: string
  csvRows: Array<Record<string, string | number | null | undefined>>
  chart: ReactNode
  chartLoading?: boolean
  chartError?: string | null
  chartEmpty?: boolean
  /** Inline snapshot table (e.g. latest quotes). Not used for raw history. */
  table?: ReactNode
  tableTitle?: string
  /** Full raw history table, opened from the chart panel header. */
  historial?: ReactNode
  historialTitle?: string
  /** Optional block rendered between the main chart and any inline table. */
  afterChart?: ReactNode
  extra?: ReactNode
}

export function DetailPageShell({
  title,
  description,
  range = '1A',
  onRangeChange,
  showRange = true,
  rangeTabs = CHART_RANGES,
  stats,
  statsUnit,
  meta,
  sources,
  updatedAtLabel,
  updatedAtShowTime,
  updatedAtPattern,
  csvFilename,
  csvRows,
  chart,
  chartLoading,
  chartError,
  chartEmpty,
  table,
  tableTitle,
  historial,
  historialTitle = 'Historial',
  afterChart,
  extra,
}: DetailPageShellProps) {
  const panelSources = sources ?? [{ name: meta.agency, url: meta.url }]

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            <GlossaryText text={title} />
          </h1>
          {description ? (
            <p className="text-muted-foreground text-xs">
              <GlossaryText text={description} />
            </p>
          ) : null}
        </div>
        <EconomiaSubNav />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {showRange && onRangeChange ? (
          <SegmentedTabs
            tabs={rangeTabs}
            value={range}
            onChange={(id) => onRangeChange(id as ChartRange)}
            aria-label="Rango"
          />
        ) : (
          <span />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <DownloadCsvButton filename={csvFilename} rows={csvRows} />
          <a
            href={meta.url}
            target="_blank"
            rel="noreferrer"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
          >
            API raw
          </a>
        </div>
      </div>

      {stats ? <SeriesStatsStrip stats={stats} unit={statsUnit} /> : null}

      <DashboardPanel
        title={title}
        description={description}
        loading={chartLoading}
        error={chartError}
        empty={chartEmpty}
        sources={panelSources}
        updatedAt={meta.lastDataDate ?? undefined}
        updatedAtLabel={updatedAtLabel}
        updatedAtShowTime={updatedAtShowTime}
        updatedAtPattern={updatedAtPattern}
        contentClassName="p-2"
        actions={
          historial ? (
            <HistorialDialog
              title={historialTitle}
              csvFilename={csvFilename}
              csvRows={csvRows}
              sources={panelSources}
              updatedAt={meta.lastDataDate ?? undefined}
              updatedAtLabel={updatedAtLabel}
              updatedAtShowTime={updatedAtShowTime}
              updatedAtPattern={updatedAtPattern}
            >
              {historial}
            </HistorialDialog>
          ) : undefined
        }
      >
        {chart}
      </DashboardPanel>

      {afterChart}

      {table ? (
        <DashboardPanel
          title={tableTitle ?? title}
          sources={panelSources}
          updatedAt={meta.lastDataDate ?? undefined}
          updatedAtLabel={updatedAtLabel}
          updatedAtShowTime={updatedAtShowTime}
          updatedAtPattern={updatedAtPattern}
        >
          {table}
        </DashboardPanel>
      ) : null}

      <SourceMetaBlock meta={meta} />
      {extra}
    </div>
  )
}
