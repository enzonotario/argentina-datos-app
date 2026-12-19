import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { DetailPageShell } from '@/features/sociedad/components/DetailPageShell'
import { filterByRange, type ChartRange } from '@/features/sociedad/lib/range'
import { computeDetailStats, toDatedValues } from '@/features/sociedad/lib/stats'
import { usePoblacion, useRipte, useSalarioReal, useSalarios } from '@/hooks/sociedad'
import { formatCompact, formatDate, formatNumber } from '@/lib/format'
import { numericPoints } from '@/services/sociedad'

export function PoblacionPage() {
  const [range, setRange] = useState<ChartRange>('MAX')
  const [mode, setMode] = useState<'anual' | 'trimestral'>('anual')
  const poblacion = usePoblacion(mode)
  const salarios = useSalarios()
  const salarioReal = useSalarioReal()
  const ripte = useRipte()

  const scaled = useMemo(
    () => toDatedValues(poblacion.data?.points ?? []),
    [poblacion.data],
  )
  const filtered = useMemo(() => filterByRange(scaled, range), [scaled, range])
  const stats = useMemo(() => computeDetailStats(filtered), [filtered])

  const series = useMemo(
    () => [
      {
        id: 'poblacion',
        name: mode === 'anual' ? 'Población (anual)' : 'Población (trimestral)',
        type: 'area' as const,
        data: filtered,
      },
    ],
    [filtered, mode],
  )

  const tableRows = useMemo(
    () =>
      [...numericPoints(poblacion.data?.points ?? [])].reverse().map((p, i, arr) => {
        const prev = arr[i + 1]
        const delta = prev ? p.value - prev.value : null
        const deltaPct =
          prev && prev.value !== 0 ? (p.value - prev.value) / prev.value : null
        return {
          fecha: p.date,
          valor: p.value,
          delta,
          deltaPct,
        }
      }),
    [poblacion.data],
  )

  const columns = useMemo<
    ColumnDef<{
      fecha: string
      valor: number
      delta: number | null
      deltaPct: number | null
    }>[]
  >(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'valor',
        header: 'Habitantes',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 0 }),
      },
      {
        accessorKey: 'delta',
        header: 'Δ',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatCompact(v)
        },
      },
      {
        accessorKey: 'deltaPct',
        header: 'Δ %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          if (v == null) return '—'
          const sign = v > 0 ? '+' : ''
          return `${sign}${formatNumber(v * 100)}%`
        },
      },
    ],
    [],
  )

  const salariosSeries = useMemo(() => {
    const nom = filterByRange(toDatedValues(salarios.data?.points ?? []), '5A')
    const real = filterByRange(toDatedValues(salarioReal.data?.points ?? []), '5A')
    const rip = filterByRange(toDatedValues(ripte.data?.points ?? []), '5A')
    return [
      { id: 'salarios', name: 'Índice salarios', type: 'line' as const, data: nom },
      { id: 'real', name: 'Salario real (idx)', type: 'line' as const, data: real },
      { id: 'ripte', name: 'RIPTE', type: 'line' as const, data: rip },
    ]
  }, [salarios.data, salarioReal.data, ripte.data])

  return (
    <DetailPageShell
      title="Población"
      description="Estimaciones de población — INDEC / SPE"
      range={range}
      onRangeChange={setRange}
      stats={stats}
      statsUnit="hab."
      meta={{
        agency: 'datos.gob.ar',
        url: poblacion.data?.meta.apiUrl ?? 'https://apis.datos.gob.ar/series/api/',
        frequency: mode === 'anual' ? 'Anual' : 'Trimestral',
        unit: 'hab.',
        lastDataDate: stats.lastDate,
      }}
      csvFilename={`poblacion-${mode}.csv`}
      csvRows={tableRows.map((r) => ({
        fecha: r.fecha,
        habitantes: r.valor,
        delta: r.delta,
        delta_pct: r.deltaPct,
      }))}
      chartLoading={poblacion.isLoading}
      chartError={poblacion.isError ? 'No se pudo cargar población' : null}
      chartEmpty={!poblacion.isLoading && !poblacion.isError && filtered.length === 0}
      chart={
        <div className="space-y-2">
          <div className="flex gap-2 px-1">
            {(['anual', 'trimestral'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={
                  mode === m
                    ? 'text-foreground font-mono text-[10px] uppercase'
                    : 'text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase'
                }
              >
                {m}
              </button>
            ))}
          </div>
          <TimeSeriesChart series={series} height={300} />
        </div>
      }
      historial={
        <HistorialTable
          data={tableRows}
          columns={columns}
          initialSorting={[{ id: 'fecha', desc: true }]}
        />
      }
      extra={
        <div className="space-y-2">
          <h2 className="font-mono text-[11px] tracking-wider uppercase">
            Salarios relacionados
          </h2>
          <TimeSeriesChart series={salariosSeries} height={220} />
          {(salarios.isError || salarioReal.isError || ripte.isError) && (
            <p className="text-destructive font-mono text-[10px]">
              Algunas series de salarios no cargaron.
            </p>
          )}
        </div>
      }
    />
  )
}
