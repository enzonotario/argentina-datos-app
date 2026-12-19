import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
} from '@/components/layout/DashboardGrid'
import { LastUpdated } from '@/components/metadata/LastUpdated'
import { ChangeCell, DashboardTable } from '@/components/tables/DashboardTable'
import { DetailPageShell } from '@/features/economia/components/DetailPageShell'
import {
  DolarProveedoresHistoryPanel,
  DolarProveedoresTablePanel,
  useDolarProveedoresState,
} from '@/features/economia/components/DolarProveedoresPanel'
import { CotizacionesOtrasMonedasPanel } from '@/features/economia/components/CotizacionesOtrasMonedasPanel'
import { PixBrlPanel } from '@/features/economia/components/PixBrlPanel'
import { filterByRange } from '@/features/economia/lib/range'
import { computeSeriesStats, toDatedValues } from '@/features/economia/lib/stats'
import { useDolarCasa } from '@/hooks/economia'
import { formatArsPrice, formatDate, formatNumber } from '@/lib/format'
import {
  computeBrecha,
  DOLAR_PANEL_SOURCES,
  dolarLiveTimestamp,
  ECONOMIA_SOURCES,
  lastDolar,
  latestDolarQuotes,
} from '@/services/economia'
import type { ChartRange, DolarQuoteRow } from '@/types/economia'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'

const CASA_TABS = [
  { id: 'all', label: 'Todas' },
  { id: 'oficial', label: 'Oficial' },
  { id: 'blue', label: 'Blue' },
  { id: 'bolsa', label: 'MEP' },
  { id: 'contadoconliqui', label: 'CCL' },
] as const

export function TipoDeCambioPage() {
  const [range, setRange] = useState<ChartRange>('1A')
  const [casaTab, setCasaTab] = useState<string>('all')
  const dolarProveedores = useDolarProveedoresState()

  const oficial = useDolarCasa('oficial')
  const blue = useDolarCasa('blue')
  const mep = useDolarCasa('bolsa')
  const ccl = useDolarCasa('contadoconliqui')

  const lastOficial = lastDolar(oficial.data ?? [])
  const lastBlue = lastDolar(blue.data ?? [])
  const lastMep = lastDolar(mep.data ?? [])
  const lastCcl = lastDolar(ccl.data ?? [])
  const lastOficialVenta = lastOficial?.venta

  const liveStamp = dolarLiveTimestamp(lastOficial, lastBlue, lastMep, lastCcl)

  const stats = useMemo(
    () =>
      computeSeriesStats(
        toDatedValues(
          filterByRange(oficial.data ?? [], range).map((p) => ({
            fecha: p.fecha,
            valor: p.venta,
          })),
        ),
      ),
    [oficial.data, range],
  )

  const series = useMemo(() => {
    const mk = (
      id: string,
      name: string,
      rows: { fecha: string; venta: number }[] | undefined,
    ) => ({
      id,
      name,
      type: 'line' as const,
      data: filterByRange(rows ?? [], range).map((p) => ({
        date: p.fecha,
        value: p.venta,
      })),
    })
    const all = [
      mk('oficial', 'Oficial', oficial.data),
      mk('blue', 'Blue', blue.data),
      mk('mep', 'MEP', mep.data),
      mk('ccl', 'CCL', ccl.data),
    ]
    if (casaTab === 'all') return all
    if (casaTab === 'bolsa') return all.filter((s) => s.id === 'mep')
    if (casaTab === 'contadoconliqui') return all.filter((s) => s.id === 'ccl')
    return all.filter((s) => s.id === casaTab)
  }, [oficial.data, blue.data, mep.data, ccl.data, range, casaTab])

  const quotes = useMemo(() => {
    return latestDolarQuotes([
      ...(oficial.data ?? []),
      ...(blue.data ?? []),
      ...(mep.data ?? []),
      ...(ccl.data ?? []),
    ])
  }, [oficial.data, blue.data, mep.data, ccl.data])

  const historyRows = useMemo(() => {
    const source =
      casaTab === 'blue'
        ? blue.data
        : casaTab === 'bolsa'
          ? mep.data
          : casaTab === 'contadoconliqui'
            ? ccl.data
            : oficial.data
    return [...(source ?? [])].reverse()
  }, [casaTab, oficial.data, blue.data, mep.data, ccl.data])

  const quoteColumns: ColumnDef<DolarQuoteRow>[] = [
    {
      accessorKey: 'casa',
      header: 'Casa',
      cell: ({ getValue }) => {
        const casa = getValue<string>()
        return (
          <span className="uppercase">
            {casa === 'bolsa' ? 'MEP' : casa === 'contadoconliqui' ? 'CCL' : casa}
          </span>
        )
      },
    },
    {
      accessorKey: 'compra',
      header: 'Compra',
      meta: { align: 'right', numeric: true },
      cell: ({ getValue }) => formatNumber(getValue<number>()),
    },
    {
      accessorKey: 'venta',
      header: 'Venta',
      meta: { align: 'right', numeric: true },
      cell: ({ getValue }) => formatNumber(getValue<number>()),
    },
    {
      accessorKey: 'var1d',
      header: 'Var 1D',
      meta: { align: 'right', numeric: true },
      cell: ({ getValue }) => {
        const v = getValue<number | null>()
        return v == null ? '—' : <ChangeCell value={v} asPercent asRatio={false} />
      },
    },
    {
      id: 'brecha',
      header: 'Brecha',
      meta: { align: 'right', numeric: true },
      cell: ({ row }) => {
        if (row.original.casa === 'oficial' || lastOficialVenta == null) return '—'
        const b = computeBrecha(row.original.venta, lastOficialVenta)
        return b == null ? '—' : `${formatNumber(b)}%`
      },
    },
    {
      id: 'actualizado',
      header: 'Actualizado',
      cell: ({ row }) => {
        const q = row.original
        if (q.live && q.fechaActualizacion) {
          return (
            <LastUpdated date={q.fechaActualizacion} label="act." pattern="dd/MM HH:mm" />
          )
        }
        return formatDate(q.fecha)
      },
    },
  ]

  const historyColumns = useMemo<
    ColumnDef<{
      casa: string
      compra: number
      venta: number
      fecha: string
      live?: true
      fechaActualizacion?: string
    }>[]
  >(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ row }) => {
          const q = row.original
          if (q.live && q.fechaActualizacion) {
            return (
              <LastUpdated date={q.fechaActualizacion} label="act." pattern="dd/MM HH:mm" />
            )
          }
          return formatDate(q.fecha)
        },
      },
      {
        accessorKey: 'compra',
        header: 'Compra',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'venta',
        header: 'Venta',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
    ],
    [],
  )

  const loading =
    oficial.isLoading || blue.isLoading || mep.isLoading || ccl.isLoading
  const error = oficial.isError || blue.isError || mep.isError || ccl.isError

  const csvRows = historyRows.map((r) => ({
    fecha: r.fecha,
    casa: r.casa,
    compra: r.compra,
    venta: r.venta,
  }))

  return (
    <DetailPageShell
      title="Tipo de cambio"
      description="Dólar oficial, blue, MEP (bolsa) y CCL — histórico + live"
      range={range}
      onRangeChange={setRange}
      stats={stats}
      statsUnit="ARS"
      meta={{
        ...ECONOMIA_SOURCES.dolares,
        agency: 'ArgentinaDatos',
        lastDataDate: liveStamp ?? lastOficial?.fecha ?? null,
      }}
      sources={[...DOLAR_PANEL_SOURCES]}
      updatedAtLabel={liveStamp ? 'act.' : undefined}
      updatedAtPattern={liveStamp ? 'dd/MM HH:mm' : undefined}
      csvFilename="tipo-de-cambio.csv"
      csvRows={csvRows}
      chartLoading={loading}
      chartError={error ? 'No se pudo cargar cotizaciones' : null}
      chartEmpty={!loading && !error && series.every((s) => s.data.length === 0)}
      chart={
        <div className="space-y-2">
          <SegmentedTabs
            tabs={[...CASA_TABS]}
            value={casaTab}
            onChange={setCasaTab}
            aria-label="Casa"
          />
          <TimeSeriesChart series={series} height={300} formatValue={formatArsPrice} />
          <p className="text-muted-foreground font-mono text-[10px]">
            Brechas vs oficial — Blue{' '}
            {computeBrecha(lastBlue?.venta ?? NaN, lastOficial?.venta ?? NaN) == null
              ? '—'
              : `${formatNumber(computeBrecha(lastBlue?.venta ?? NaN, lastOficial?.venta ?? NaN)!)}%`}
            {' · '}MEP{' '}
            {computeBrecha(lastMep?.venta ?? NaN, lastOficial?.venta ?? NaN) == null
              ? '—'
              : `${formatNumber(computeBrecha(lastMep?.venta ?? NaN, lastOficial?.venta ?? NaN)!)}%`}
            {' · '}CCL{' '}
            {computeBrecha(lastCcl?.venta ?? NaN, lastOficial?.venta ?? NaN) == null
              ? '—'
              : `${formatNumber(computeBrecha(lastCcl?.venta ?? NaN, lastOficial?.venta ?? NaN)!)}%`}
          </p>
        </div>
      }
      tableTitle="Últimas cotizaciones"
      table={
        <DashboardTable
          data={quotes}
          columns={quoteColumns}
          initialSorting={[{ id: 'casa', desc: false }]}
        />
      }
      extra={
        <div className="space-y-3">
          <DashboardGrid>
            <DashboardRow>
              <DashboardCell span={8}>
                <DolarProveedoresTablePanel state={dolarProveedores} />
              </DashboardCell>
              <DashboardCell span={4}>
                <PixBrlPanel />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={12}>
                <DolarProveedoresHistoryPanel state={dolarProveedores} />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={12}>
                <CotizacionesOtrasMonedasPanel />
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>

          <div className="bg-panel border-border rounded-sm border p-2">
            <div className="text-muted-foreground mb-2 font-mono text-[10px] tracking-wider uppercase">
              Historial ({casaTab === 'all' ? 'oficial' : casaTab})
            </div>
            <div className="max-h-[28rem] overflow-y-auto">
              <DashboardTable
                data={historyRows.slice(0, 500)}
                columns={historyColumns}
                initialSorting={[{ id: 'fecha', desc: true }]}
              />
            </div>
          </div>
        </div>
      }
    />
  )
}
