import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useCotizacionMoneda, useCotizaciones } from '@/hooks/economia'
import { formatDate, formatNumber } from '@/lib/format'
import {
  FINANZAS_ENDPOINTS,
  historyForCurrency,
  latestNonUsdQuotes,
} from '@/services/finanzas'
import {
  NON_USD_CURRENCIES,
  type CotizacionMoneda,
  type NonUsdCurrency,
} from '@/types/finanzas'

export const COTIZACIONES_OTRAS_MONEDAS_PANEL_KEY = 'cotizaciones-otras-monedas'

const CURRENCY_TABS = NON_USD_CURRENCIES.map((id) => ({ id, label: id }))

/** Drop non-positive quotes and isolated prints far below the series median. */
function chartPoints(history: CotizacionMoneda[]) {
  const points = history
    .filter((p) => p.venta != null && p.venta > 0)
    .map((p) => ({ date: p.fecha, value: p.venta as number }))
  const values = points.map((p) => p.value).sort((a, b) => a - b)
  const median = values[Math.floor(values.length / 2)]
  if (median == null) return points
  return points.filter((p) => p.value >= median * 0.2)
}

/** Latest official quotes and history for non-USD currencies. */
export function CotizacionesOtrasMonedasPanel() {
  const [moneda, setMoneda] = useState<NonUsdCurrency>('EUR')
  const allQ = useCotizaciones()
  const historyQ = useCotizacionMoneda(moneda)

  const latest = useMemo(
    () => latestNonUsdQuotes(allQ.data ?? []),
    [allQ.data],
  )
  const history = useMemo(
    () => historyForCurrency(historyQ.data ?? [], moneda),
    [historyQ.data, moneda],
  )
  const series = useMemo(
    () => [
      {
        id: moneda,
        name: `${moneda} venta`,
        type: 'line' as const,
        data: chartPoints(history),
      },
    ],
    [history, moneda],
  )

  const columns = useMemo<ColumnDef<CotizacionMoneda>[]>(
    () => [
      { accessorKey: 'moneda', header: 'Moneda' },
      {
        accessorKey: 'compra',
        header: 'Compra',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'venta',
        header: 'Venta',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
    ],
    [],
  )

  const loading = allQ.isLoading || historyQ.isLoading
  const error = allQ.isError || historyQ.isError
  const lastFecha = history.at(-1)?.fecha ?? latest[0]?.fecha

  return (
    <DashboardPanel
      title="Cotizaciones de otras monedas"
      panelKey={COTIZACIONES_OTRAS_MONEDAS_PANEL_KEY}
      description="Últimas cotizaciones oficiales y serie histórica (ARS)"
      tabs={CURRENCY_TABS}
      activeTab={moneda}
      onTabChange={(id) => setMoneda(id as NonUsdCurrency)}
      loading={loading}
      error={error ? 'No se pudieron cargar las cotizaciones' : null}
      empty={!loading && !error && latest.length === 0 && history.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.cotizacionMoneda(moneda)}
      updatedAt={lastFecha}
    >
      {latest.length > 0 || history.length > 0 ? (
        <div className="space-y-3">
          <DashboardTable data={latest} columns={columns} />
          <TimeSeriesChart series={series} height={220} showLegend={false} />
        </div>
      ) : null}
    </DashboardPanel>
  )
}
