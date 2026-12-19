import type { ReactNode } from 'react'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialDialog } from '@/components/panels/HistorialDialog'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { DownloadCsvButton } from '@/features/sociedad/components/DownloadCsvButton'
import { SeriesStatsStrip } from '@/features/sociedad/components/SeriesStatsStrip'
import {
  SourceMetaBlock,
  type SourceMeta,
} from '@/features/sociedad/components/SourceMetaBlock'
import { SociedadSubNav } from '@/features/sociedad/components/SociedadSubNav'
import { CHART_RANGES, type ChartRange } from '@/features/sociedad/lib/range'
import type { DetailStats } from '@/features/sociedad/lib/stats'

interface DetailPageShellProps {
  title: string
  description?: string
  range?: ChartRange
  onRangeChange?: (range: ChartRange) => void
  showRange?: boolean
  stats?: DetailStats
  statsUnit?: string
  meta: SourceMeta
  csvFilename: string
  csvRows: Array<Record<string, string | number | null | undefined>>
  chart: ReactNode
  chartLoading?: boolean
  chartError?: string | null
  chartEmpty?: boolean
  /** Inline snapshot table. Not used for raw history. */
  table?: ReactNode
  tableTitle?: string
  /** Full raw history table, opened from the chart panel header. */
  historial?: ReactNode
  historialTitle?: string
  extra?: ReactNode
}

export function DetailPageShell({
  title,
  description,
  range = '5A',
  onRangeChange,
  showRange = true,
  stats,
  statsUnit,
  meta,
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
  extra,
}: DetailPageShellProps) {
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
        <SociedadSubNav />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {showRange && onRangeChange ? (
          <SegmentedTabs
            tabs={CHART_RANGES}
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
        sourceName={meta.agency}
        sourceUrl={meta.url}
        updatedAt={meta.lastDataDate ?? undefined}
        contentClassName="p-2"
        actions={
          historial ? (
            <HistorialDialog
              title={historialTitle}
              csvFilename={csvFilename}
              csvRows={csvRows}
              sourceName={meta.agency}
              sourceUrl={meta.url}
              updatedAt={meta.lastDataDate ?? undefined}
            >
              {historial}
            </HistorialDialog>
          ) : undefined
        }
      >
        {chart}
      </DashboardPanel>

      {table ? (
        <DashboardPanel
          title={tableTitle ?? title}
          sourceName={meta.agency}
          sourceUrl={meta.url}
          updatedAt={meta.lastDataDate ?? undefined}
        >
          {table}
        </DashboardPanel>
      ) : null}

      <SourceMetaBlock meta={meta} />
      {extra}
    </div>
  )
}
