import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { DetailPageShell } from '@/features/sociedad/components/DetailPageShell'
import { displayScale } from '@/features/sociedad/lib/display'
import { filterByRange, type ChartRange } from '@/features/sociedad/lib/range'
import { computeDetailStats, toDatedValues } from '@/features/sociedad/lib/stats'
import { useActividad, useDesempleo, useEmpleo } from '@/hooks/sociedad'
import { formatDate, formatNumber } from '@/lib/format'
import { numericPoints } from '@/services/sociedad'

export function EmpleoPage() {
  const [range, setRange] = useState<ChartRange>('5A')
  const desempleo = useDesempleo()
  const empleo = useEmpleo()
  const actividad = useActividad()

  const scale = displayScale(desempleo.data)

  const desScaled = useMemo(
    () => toDatedValues(desempleo.data?.points ?? [], { scale }),
    [desempleo.data, scale],
  )
  const empScaled = useMemo(
    () => toDatedValues(empleo.data?.points ?? [], { scale: displayScale(empleo.data) }),
    [empleo.data],
  )
  const actScaled = useMemo(
    () =>
      toDatedValues(actividad.data?.points ?? [], {
        scale: displayScale(actividad.data),
      }),
    [actividad.data],
  )

  const desFiltered = useMemo(() => filterByRange(desScaled, range), [desScaled, range])
  const empFiltered = useMemo(() => filterByRange(empScaled, range), [empScaled, range])
  const actFiltered = useMemo(() => filterByRange(actScaled, range), [actScaled, range])

  const stats = useMemo(() => computeDetailStats(desFiltered), [desFiltered])

  const series = useMemo(
    () => [
      {
        id: 'desempleo',
        name: 'Desocupación %',
        type: 'line' as const,
        data: desFiltered,
      },
      { id: 'empleo', name: 'Empleo %', type: 'line' as const, data: empFiltered },
      { id: 'actividad', name: 'Actividad %', type: 'line' as const, data: actFiltered },
    ],
    [desFiltered, empFiltered, actFiltered],
  )

  const tableRows = useMemo(() => {
    const empMap = new Map(
      numericPoints(empleo.data?.points ?? []).map((p) => [p.date, p.value]),
    )
    const actMap = new Map(
      numericPoints(actividad.data?.points ?? []).map((p) => [p.date, p.value]),
    )
    return [...numericPoints(desempleo.data?.points ?? [])].reverse().map((p) => ({
      fecha: p.date,
      desocupacion: p.value * 100,
      empleo: empMap.has(p.date) ? empMap.get(p.date)! * 100 : null,
      actividad: actMap.has(p.date) ? actMap.get(p.date)! * 100 : null,
    }))
  }, [desempleo.data, empleo.data, actividad.data])

  const columns = useMemo<
    ColumnDef<{
      fecha: string
      desocupacion: number
      empleo: number | null
      actividad: number | null
    }>[]
  >(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'desocupacion',
        header: 'Desocupación %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'empleo',
        header: 'Empleo %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'actividad',
        header: 'Actividad %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
    ],
    [],
  )

  const lastDate = stats.lastDate

  return (
    <DetailPageShell
      title="Empleo"
      description="Tasas de desocupación, empleo y actividad — EPH continua"
      range={range}
      onRangeChange={setRange}
      stats={stats}
      statsUnit="%"
      meta={{
        agency: 'datos.gob.ar',
        url: desempleo.data?.meta.apiUrl ?? 'https://apis.datos.gob.ar/series/api/',
        frequency: 'Trimestral',
        unit: '%',
        lastDataDate: lastDate,
      }}
      csvFilename="empleo-eph.csv"
      csvRows={tableRows}
      chartLoading={desempleo.isLoading || empleo.isLoading || actividad.isLoading}
      chartError={
        desempleo.isError && empleo.isError && actividad.isError
          ? 'No se pudieron cargar las series de empleo'
          : null
      }
      chartEmpty={!desempleo.isLoading && !desempleo.isError && desFiltered.length === 0}
      chart={<TimeSeriesChart series={series} height={320} />}
      historial={
        <HistorialTable
          data={tableRows}
          columns={columns}
          initialSorting={[{ id: 'fecha', desc: true }]}
        />
      }
    />
  )
}
