import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { DetailPageShell } from '@/features/economia/components/DetailPageShell'
import { filterByRange } from '@/features/economia/lib/range'
import { computeSeriesStats, toDatedValues } from '@/features/economia/lib/stats'
import { useReservas } from '@/hooks/economia'
import { formatDate, formatMillionScale } from '@/lib/format'
import { ECONOMIA_SOURCES } from '@/services/economia'
import type { ChartRange, ReservaPunto } from '@/types/economia'

export function ReservasPage() {
  const [range, setRange] = useState<ChartRange>('1A')
  const reservas = useReservas()

  const filtered = useMemo(
    () => filterByRange(reservas.data ?? [], range),
    [reservas.data, range],
  )

  const stats = useMemo(
    () => computeSeriesStats(toDatedValues(filtered)),
    [filtered],
  )

  const series = useMemo(
    () => [
      {
        id: 'reservas',
        name: 'Reservas (USD)',
        type: 'area' as const,
        data: filtered.map((p) => ({ date: p.fecha, value: p.valor })),
      },
    ],
    [filtered],
  )

  const tableRows = useMemo(
    () => [...(reservas.data ?? [])].reverse(),
    [reservas.data],
  )

  const columns = useMemo<ColumnDef<ReservaPunto>[]>(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'valor',
        header: 'Millones USD',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatMillionScale(getValue<number>()),
      },
    ],
    [],
  )

  const last = reservas.data?.[reservas.data.length - 1]

  return (
    <DetailPageShell
      title="Reservas internacionales"
      description="BCRA Estadísticas v4 · Monetarias variable 1"
      range={range}
      onRangeChange={setRange}
      stats={stats}
      statsUnit="millones USD"
      meta={{
        ...ECONOMIA_SOURCES.reservas,
        lastDataDate: last?.fecha ?? null,
        unit: 'millones de USD',
      }}
      csvFilename="reservas.csv"
      csvRows={tableRows.map((r) => ({ fecha: r.fecha, valor: r.valor }))}
      chartLoading={reservas.isLoading}
      chartError={reservas.isError ? 'No se pudo cargar reservas' : null}
      chartEmpty={
        !reservas.isLoading && !reservas.isError && filtered.length === 0
      }
      chart={
        <TimeSeriesChart
          series={series}
          height={320}
          showLegend={false}
          formatValue={formatMillionScale}
        />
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
