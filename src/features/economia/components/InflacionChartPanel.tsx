import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { filterByRange } from '@/features/economia/lib/range'
import { useInflacionInteranual, useInflacionMensual } from '@/hooks/economia'
import { ECONOMIA_SOURCES, lastFechaValor } from '@/services/economia'
import { CHART_RANGES, INFLATION_RANGES, type ChartRange } from '@/types/economia'

export function InflacionChartPanel({
  initialRange = '5A',
  showDetailLink = true,
  height = 220,
}: {
  initialRange?: ChartRange
  showDetailLink?: boolean
  height?: number
}) {
  const [inflationRange, setInflationRange] = useState<ChartRange>(initialRange)
  const inflacion = useInflacionMensual()
  const inflacionYoY = useInflacionInteranual()
  const lastInf = lastFechaValor(inflacion.data ?? [])

  const inflationSeries = useMemo(() => {
    const mensual = filterByRange(inflacion.data ?? [], inflationRange).map((p) => ({
      date: p.fecha,
      value: p.valor,
    }))
    const yoy = filterByRange(inflacionYoY.data ?? [], inflationRange).map((p) => ({
      date: p.fecha,
      value: p.valor,
    }))
    return [
      { id: 'mensual', name: 'Mensual %', type: 'bar' as const, data: mensual },
      { id: 'yoy', name: 'Interanual %', type: 'line' as const, data: yoy },
    ]
  }, [inflacion.data, inflacionYoY.data, inflationRange])

  return (
    <DashboardPanel
      title="Inflación"
      description="IPC mensual (barras) + interanual (línea)"
      tabs={INFLATION_RANGES.length ? INFLATION_RANGES : CHART_RANGES}
      activeTab={inflationRange}
      onTabChange={(id) => setInflationRange(id as ChartRange)}
      loading={inflacion.isLoading || inflacionYoY.isLoading}
      error={
        inflacion.isError || inflacionYoY.isError ? 'No se pudo cargar inflación' : null
      }
      empty={
        !inflacion.isLoading &&
        !inflacionYoY.isLoading &&
        !inflacion.isError &&
        !inflacionYoY.isError &&
        inflationSeries.every((s) => s.data.length === 0)
      }
      sourceName={ECONOMIA_SOURCES.inflacion.agency}
      sourceUrl={ECONOMIA_SOURCES.inflacion.url}
      updatedAt={lastInf?.fecha}
      actions={
        showDetailLink ? (
          <Link
            to="/economia/inflacion"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
            {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
          >
            Detalle
          </Link>
        ) : undefined
      }
    >
      <TimeSeriesChart series={inflationSeries} height={height} />
    </DashboardPanel>
  )
}
