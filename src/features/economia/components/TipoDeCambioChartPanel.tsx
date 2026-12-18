import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { filterByRange } from '@/features/economia/lib/range'
import { useDolarCasa } from '@/hooks/economia'
import { formatArsPrice } from '@/lib/format'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import {
  DOLAR_PANEL_SOURCES,
  dolarLiveTimestamp,
  lastDolar,
} from '@/services/economia'
import { CHART_RANGES, type ChartRange } from '@/types/economia'

export function TipoDeCambioChartPanel({
  initialRange = '1A',
  showDetailLink = true,
  height = 220,
}: {
  initialRange?: ChartRange
  showDetailLink?: boolean
  height?: number
}) {
  const [fxRange, setFxRange] = useState<ChartRange>(initialRange)
  const oficial = useDolarCasa('oficial')
  const blue = useDolarCasa('blue')
  const mep = useDolarCasa('bolsa')
  const ccl = useDolarCasa('contadoconliqui')

  const lastOficial = lastDolar(oficial.data ?? [])
  const lastBlue = lastDolar(blue.data ?? [])
  const lastMep = lastDolar(mep.data ?? [])
  const lastCcl = lastDolar(ccl.data ?? [])
  const fxLiveAt = dolarLiveTimestamp(lastOficial, lastBlue, lastMep, lastCcl)
  const fxHasLive = Boolean(
    lastOficial?.live || lastBlue?.live || lastMep?.live || lastCcl?.live,
  )
  const fxLoading =
    oficial.isLoading || blue.isLoading || mep.isLoading || ccl.isLoading
  const fxError = oficial.isError || blue.isError || mep.isError || ccl.isError
  const fxEmpty =
    !fxLoading &&
    !fxError &&
    [oficial.data, blue.data, mep.data, ccl.data].every((d) => (d?.length ?? 0) === 0)

  const fxSeries = useMemo(() => {
    const mapCasa = (
      id: string,
      name: string,
      rows: { fecha: string; venta: number }[] | undefined,
    ) => ({
      id,
      name,
      type: 'line' as const,
      data: filterByRange(rows ?? [], fxRange).map((p) => ({
        date: p.fecha,
        value: p.venta,
      })),
    })
    return [
      mapCasa('oficial', 'Oficial', oficial.data),
      mapCasa('blue', 'Blue', blue.data),
      mapCasa('mep', 'MEP', mep.data),
      mapCasa('ccl', 'CCL', ccl.data),
    ]
  }, [oficial.data, blue.data, mep.data, ccl.data, fxRange])

  return (
    <DashboardPanel
      title="Tipo de cambio"
      description="Oficial · Blue · MEP · CCL (venta)"
      tabs={CHART_RANGES}
      activeTab={fxRange}
      onTabChange={(id) => setFxRange(id as ChartRange)}
      loading={fxLoading}
      error={fxError ? 'No se pudo cargar cotizaciones' : null}
      empty={fxEmpty}
      sources={[...DOLAR_PANEL_SOURCES]}
      updatedAt={fxLiveAt ?? lastOficial?.fecha}
      updatedAtLabel={fxHasLive ? 'act.' : undefined}
      updatedAtPattern={fxHasLive ? 'dd/MM HH:mm' : undefined}
      actions={
        showDetailLink ? (
          <Link
            to="/economia/tipo-de-cambio"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
            {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
          >
            Detalle
          </Link>
        ) : undefined
      }
    >
      <TimeSeriesChart series={fxSeries} height={height} formatValue={formatArsPrice} />
    </DashboardPanel>
  )
}
