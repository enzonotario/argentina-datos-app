import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ChangeCell, DashboardTable } from '@/components/tables/DashboardTable'
import { DetailPageShell } from '@/features/economia/components/DetailPageShell'
import { filterByRange } from '@/features/economia/lib/range'
import { computeSeriesStats, toDatedValues } from '@/features/economia/lib/stats'
import { useEmae, useEmaeOriginal } from '@/hooks/economia'
import { formatDate, formatNumber } from '@/lib/format'
import { emaeYoySeries, ECONOMIA_SOURCES } from '@/services/economia'
import type { ChartRange } from '@/types/economia'

interface EmaeRow {
  date: string
  value: number
  yoy: number | null
}

export function ActividadEconomicaPage() {
  const [range, setRange] = useState<ChartRange>('5A')
  const emae = useEmae()
  const emaeOriginal = useEmaeOriginal()

  const points = useMemo(
    () =>
      (emae.data ?? [])
        .filter((p): p is { date: string; value: number } => p.value != null)
        .map((p) => ({ date: p.date, value: p.value })),
    [emae.data],
  )

  const yoy = useMemo(() => emaeYoySeries(emaeOriginal.data ?? []), [emaeOriginal.data])
  const yoyByDate = useMemo(() => new Map(yoy.map((p) => [p.date, p.value])), [yoy])

  const filtered = useMemo(() => filterByRange(points, range), [points, range])
  const yoyFiltered = useMemo(() => filterByRange(yoy, range), [yoy, range])

  const stats = useMemo(
    () => computeSeriesStats(toDatedValues(filtered)),
    [filtered],
  )

  const levelSeries = useMemo(
    () => [
      {
        id: 'emae',
        name: 'EMAE desestacionalizado',
        type: 'line' as const,
        data: filtered,
      },
    ],
    [filtered],
  )

  const yoySeries = useMemo(
    () => [
      {
        id: 'emae-yoy',
        name: 'EMAE YoY (serie original)',
        type: 'bar' as const,
        data: yoyFiltered,
      },
    ],
    [yoyFiltered],
  )

  const tableRows = useMemo<EmaeRow[]>(
    () =>
      [...points]
        .reverse()
        .map((p) => ({
          date: p.date,
          value: p.value,
          yoy: yoyByDate.get(p.date) ?? null,
        })),
    [points, yoyByDate],
  )

  const columns = useMemo<ColumnDef<EmaeRow>[]>(
    () => [
      {
        accessorKey: 'date',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'value',
        header: 'Índice desest.',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'yoy',
        header: 'YoY original %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : <ChangeCell value={v} asPercent={false} />
        },
      },
    ],
    [],
  )

  const last = points[points.length - 1]
  const lastYoy = yoy[yoy.length - 1]
  const loading = emae.isLoading || emaeOriginal.isLoading
  const error = emae.isError || emaeOriginal.isError

  return (
    <DetailPageShell
      title="Actividad económica"
      description="Nivel desestacionalizado + YoY de la serie original (base 2004)"
      range={range}
      onRangeChange={setRange}
      stats={stats}
      meta={{
        ...ECONOMIA_SOURCES.emae,
        lastDataDate: last?.date ?? lastYoy?.date ?? null,
      }}
      csvFilename="emae.csv"
      csvRows={tableRows.map((r) => ({
        fecha: r.date,
        indice_desest: r.value,
        yoy_original_pct: r.yoy,
      }))}
      chartLoading={loading}
      chartError={error ? 'No se pudo cargar EMAE' : null}
      chartEmpty={!loading && !error && filtered.length === 0}
      chart={
        <div className="space-y-3">
          <TimeSeriesChart series={levelSeries} height={260} showLegend={false} />
          <p className="text-muted-foreground font-mono text-[10px] uppercase tracking-wider">
            Nivel · desestacionalizado
          </p>
        </div>
      }
      table={
        <DashboardTable
          data={tableRows}
          columns={columns}
          initialSorting={[{ id: 'date', desc: true }]}
        />
      }
      extra={
        <DashboardPanel
          title="EMAE YoY"
          description="Variación interanual sobre serie original (no desestacionalizada)"
          loading={emaeOriginal.isLoading}
          error={emaeOriginal.isError ? 'No se pudo cargar EMAE original' : null}
          empty={
            !emaeOriginal.isLoading &&
            !emaeOriginal.isError &&
            yoyFiltered.length === 0
          }
          sourceName={ECONOMIA_SOURCES.emaeOriginal.agency}
          sourceUrl={ECONOMIA_SOURCES.emaeOriginal.url}
          updatedAt={lastYoy?.date}
        >
          <TimeSeriesChart series={yoySeries} height={220} showLegend={false} />
        </DashboardPanel>
      }
    />
  )
}
