import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { DownloadCsvButton } from '@/features/economia/components/DownloadCsvButton'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { useBonosCer } from '@/hooks/economia'
import { formatDate, formatDateTime, formatNumber } from '@/lib/format'
import { ECONOMIA_SOURCES } from '@/services/economia'
import type { BonoCer } from '@/types/economia'

export function BonosPage() {
  const bonos = useBonosCer()

  const columns = useMemo<ColumnDef<BonoCer>[]>(
    () => [
      { accessorKey: 'ticker', header: 'Ticker' },
      {
        accessorKey: 'precioArs',
        header: 'Precio ARS',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'tirPorcentaje',
        header: 'TIR %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'fechaVencimiento',
        header: 'Vencimiento',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'volumen',
        header: 'Volumen',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 0 }),
      },
    ],
    [],
  )

  const rows = bonos.data?.bonos ?? []
  const csvRows = rows.map((b) => ({
    ticker: b.ticker,
    precioArs: b.precioArs,
    tirPorcentaje: b.tirPorcentaje,
    fechaVencimiento: b.fechaVencimiento,
    volumen: b.volumen,
  }))

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Bonos CER</h1>
          <p className="text-muted-foreground text-xs">
            Cotizaciones y TIR de bonos ajustados por CER. No hay curva soberana hard-currency
            en la API pública.
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <DownloadCsvButton
          filename="bonos-cer.csv"
          rows={csvRows}
          disabled={rows.length === 0}
        />
        <a
          href={ECONOMIA_SOURCES.bonosCer.url}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
        >
          API raw
        </a>
      </div>

      <DashboardPanel
        title="Bonos CER"
        description={
          bonos.data?.fechaActualizacion
            ? `Actualizado ${formatDateTime(bonos.data.fechaActualizacion)}`
            : undefined
        }
        loading={bonos.isLoading}
        error={bonos.isError ? 'No se pudo cargar bonos CER' : null}
        empty={!bonos.isLoading && !bonos.isError && rows.length === 0}
        sourceName={ECONOMIA_SOURCES.bonosCer.agency}
        sourceUrl={ECONOMIA_SOURCES.bonosCer.url}
        updatedAt={bonos.data?.fechaActualizacion}
      >
        <DashboardTable
          data={rows}
          columns={columns}
          initialSorting={[{ id: 'fechaVencimiento', desc: false }]}
        />
      </DashboardPanel>

      <SourceMetaBlock
        meta={{
          ...ECONOMIA_SOURCES.bonosCer,
          lastDataDate: bonos.data?.fechaActualizacion ?? null,
        }}
      />
    </div>
  )
}
