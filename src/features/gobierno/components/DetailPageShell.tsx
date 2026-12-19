import type { ReactNode } from 'react'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialDialog } from '@/components/panels/HistorialDialog'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { GobiernoSubnav } from '@/features/gobierno/components/GobiernoSubnav'
import { Button } from '@/components/ui/button'
import { downloadCsv } from '@/features/gobierno/lib/csv'
import type { DataSourceMeta } from '@/types/economia'
import { formatDate } from '@/lib/format'

interface DetailPageShellProps {
  title: string
  description?: string
  meta: DataSourceMeta
  csvFilename: string
  csvRows: Array<Record<string, string | number | null | undefined>>
  chart: ReactNode
  chartLoading?: boolean
  chartError?: string | null
  chartEmpty?: boolean
  historial?: ReactNode
  historialTitle?: string
  kpis?: ReactNode
  afterChart?: ReactNode
  extra?: ReactNode
}

function csvMatrix(
  rows: Array<Record<string, string | number | null | undefined>>,
): string[][] {
  if (rows.length === 0) return []
  const keys = Object.keys(rows[0]!)
  return [keys, ...rows.map((row) => keys.map((key) => String(row[key] ?? '')))]
}

export function DetailPageShell({
  title,
  description,
  meta,
  csvFilename,
  csvRows,
  chart,
  chartLoading,
  chartError,
  chartEmpty,
  historial,
  historialTitle = 'Historial',
  kpis,
  afterChart,
  extra,
}: DetailPageShellProps) {
  const panelSources = [{ name: meta.agency, url: meta.url }]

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
        <GobiernoSubnav />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={csvRows.length === 0}
          onClick={() => downloadCsv(csvFilename, csvMatrix(csvRows))}
          className="font-mono text-[10px] uppercase"
        >
          Descargar CSV
        </Button>
        <a
          href={meta.url}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
        >
          API raw
        </a>
      </div>

      {kpis}

      <DashboardPanel
        title={title}
        description={description}
        loading={chartLoading}
        error={chartError}
        empty={chartEmpty}
        sources={panelSources}
        updatedAt={meta.lastDataDate ?? undefined}
        contentClassName="p-2"
        actions={
          historial ? (
            <HistorialDialog
              title={historialTitle}
              csvFilename={csvFilename}
              csvRows={csvRows}
              sources={panelSources}
              updatedAt={meta.lastDataDate ?? undefined}
            >
              {historial}
            </HistorialDialog>
          ) : undefined
        }
      >
        {chart}
      </DashboardPanel>

      {afterChart}

      <dl className="text-muted-foreground grid gap-1 font-mono text-[10px] sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="tracking-wider uppercase">Agencia</dt>
          <dd className="text-foreground text-xs">{meta.agency}</dd>
        </div>
        <div>
          <dt className="tracking-wider uppercase">Frecuencia</dt>
          <dd className="text-foreground text-xs">{meta.frequency}</dd>
        </div>
        <div>
          <dt className="tracking-wider uppercase">Último dato</dt>
          <dd className="text-foreground text-xs">
            {meta.lastDataDate ? formatDate(meta.lastDataDate) : '—'}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="tracking-wider uppercase">API</dt>
          <dd className="text-foreground truncate text-xs">
            <a
              href={meta.url}
              target="_blank"
              rel="noreferrer"
              className="underline-offset-2 hover:underline"
            >
              {meta.url}
            </a>
          </dd>
        </div>
      </dl>
      {extra}
    </div>
  )
}
