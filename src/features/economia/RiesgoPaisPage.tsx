import { absoluteChangeFromPercent } from '@/lib/change'
import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { DetailPageShell } from '@/features/economia/components/DetailPageShell'
import { KpiSlot } from '@/features/economia/components/KpiSlot'
import { RiesgoPaisUltimoCard } from '@/features/economia/components/RiesgoPaisUltimoCard'
import { filterByRange } from '@/features/economia/lib/range'
import { computeSeriesStats, toDatedValues } from '@/features/economia/lib/stats'
import { useRiesgoPais, useRiesgoPaisActual } from '@/hooks/economia'
import { formatDate, formatDateTime, formatNumber } from '@/lib/format'
import { ECONOMIA_SOURCES, lastFechaValor } from '@/services/economia'
import type { ChartRange, FechaValor } from '@/types/economia'

export function RiesgoPaisPage() {
  const [range, setRange] = useState<ChartRange>('1A')
  const history = useRiesgoPais()
  const actual = useRiesgoPaisActual()

  const filtered = useMemo(
    () => filterByRange(history.data ?? [], range),
    [history.data, range],
  )

  const stats = useMemo(
    () => computeSeriesStats(toDatedValues(filtered)),
    [filtered],
  )

  const series = useMemo(
    () => [
      {
        id: 'riesgo',
        name: 'Riesgo país',
        type: 'area' as const,
        data: filtered.map((p) => ({ date: p.fecha, value: p.valor })),
      },
    ],
    [filtered],
  )

  const tableRows = useMemo(
    () => [...(history.data ?? [])].reverse(),
    [history.data],
  )

  const columns = useMemo<ColumnDef<FechaValor>[]>(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'valor',
        header: 'Valor (bps)',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>(), { maximumFractionDigits: 0 }),
      },
    ],
    [],
  )

  const last = lastFechaValor(history.data ?? [])

  return (
    <DetailPageShell
      title="Riesgo país"
      description="ArgentinaDatos — histórico + actual intradía"
      range={range}
      onRangeChange={setRange}
      stats={stats}
      statsUnit="bps"
      meta={{
        ...ECONOMIA_SOURCES.riesgoPais,
        lastDataDate: actual.data?.fecha ?? last?.fecha ?? null,
      }}
      csvFilename="riesgo-pais.csv"
      csvRows={tableRows.map((r) => ({ fecha: r.fecha, valor: r.valor }))}
      chartLoading={history.isLoading}
      chartError={history.isError ? 'No se pudo cargar riesgo país' : null}
      chartEmpty={
        !history.isLoading && !history.isError && filtered.length === 0
      }
      chart={
        <div className="space-y-3">
          <div className="grid max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
            <RiesgoPaisUltimoCard />
            <KpiSlot
              label="Actual (intradía)"
              loading={actual.isLoading}
              error={actual.isError}
              value={actual.data?.valor}
              change={actual.data?.variacionPorcentual}
              changePoints={absoluteChangeFromPercent(
                actual.data?.valor,
                actual.data?.variacionPorcentual,
              )}
              changeInvert
              changeAsPercent
              changeAsRatio={false}
              footer={
                actual.data
                  ? formatDateTime(actual.data.fechaActualizacion)
                  : '—'
              }
            />
          </div>
          <TimeSeriesChart series={series} height={300} showLegend={false} />
        </div>
      }
      table={
        <DashboardTable
          data={tableRows}
          columns={columns}
          initialSorting={[{ id: 'fecha', desc: true }]}
        />
      }
    />
  )
}
