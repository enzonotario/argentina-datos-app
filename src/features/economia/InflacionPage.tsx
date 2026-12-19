import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { DetailPageShell } from '@/features/economia/components/DetailPageShell'
import { InflacionAcumuladaPresidentesPanel } from '@/features/economia/components/InflacionAcumuladaPresidentesPanel'
import { filterByRange } from '@/features/economia/lib/range'
import { computeSeriesStats, toDatedValues } from '@/features/economia/lib/stats'
import { useInflacionInteranual, useInflacionMensual } from '@/hooks/economia'
import { formatDate, formatNumber } from '@/lib/format'
import { ECONOMIA_SOURCES } from '@/services/economia'
import type { ChartRange, FechaValor } from '@/types/economia'
import { INFLATION_RANGES } from '@/types/economia'

export function InflacionPage() {
  const [range, setRange] = useState<ChartRange>('5A')
  const mensual = useInflacionMensual()
  const yoy = useInflacionInteranual()

  const mensualFiltered = useMemo(
    () => filterByRange(mensual.data ?? [], range),
    [mensual.data, range],
  )
  const yoyFiltered = useMemo(
    () => filterByRange(yoy.data ?? [], range),
    [yoy.data, range],
  )

  const stats = useMemo(
    () => computeSeriesStats(toDatedValues(mensualFiltered)),
    [mensualFiltered],
  )

  const series = useMemo(
    () => [
      {
        id: 'mensual',
        name: 'Mensual %',
        type: 'bar' as const,
        data: mensualFiltered.map((p) => ({ date: p.fecha, value: p.valor })),
      },
      {
        id: 'yoy',
        name: 'Interanual %',
        type: 'line' as const,
        data: yoyFiltered.map((p) => ({ date: p.fecha, value: p.valor })),
      },
    ],
    [mensualFiltered, yoyFiltered],
  )

  const tableRows = useMemo(() => {
    const yoyMap = new Map((yoy.data ?? []).map((p) => [p.fecha, p.valor]))
    return [...(mensual.data ?? [])].reverse().map((p) => ({
      fecha: p.fecha,
      mensual: p.valor,
      interanual: yoyMap.get(p.fecha) ?? null,
    }))
  }, [mensual.data, yoy.data])

  const columns = useMemo<
    ColumnDef<{ fecha: string; mensual: number; interanual: number | null }>[]
  >(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'mensual',
        header: 'Mensual %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'interanual',
        header: 'Interanual %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
    ],
    [],
  )

  const csvRows = tableRows.map((r) => ({
    fecha: r.fecha,
    mensual: r.mensual,
    interanual: r.interanual,
  }))

  const last = (mensual.data ?? [])[(mensual.data?.length ?? 0) - 1] as
    | FechaValor
    | undefined

  return (
    <DetailPageShell
      title="Inflación"
      description="IPC nacional — variación mensual e interanual"
      range={range}
      onRangeChange={setRange}
      rangeTabs={INFLATION_RANGES}
      stats={stats}
      statsUnit="%"
      meta={{
        ...ECONOMIA_SOURCES.inflacion,
        lastDataDate: last?.fecha ?? null,
      }}
      csvFilename="inflacion.csv"
      csvRows={csvRows}
      chartLoading={mensual.isLoading || yoy.isLoading}
      chartError={
        mensual.isError || yoy.isError ? 'No se pudo cargar inflación' : null
      }
      chartEmpty={
        !mensual.isLoading &&
        !yoy.isLoading &&
        !mensual.isError &&
        !yoy.isError &&
        mensualFiltered.length === 0
      }
      chart={<TimeSeriesChart series={series} height={320} presidentialBands />}
      afterChart={<InflacionAcumuladaPresidentesPanel />}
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
