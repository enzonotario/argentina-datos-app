import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { useRiesgoPais, useRiesgoPaisActual } from '@/hooks/economia'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { ECONOMIA_SOURCES, lastFechaValor } from '@/services/economia'

export function RiesgoPaisChartPanel({
  showDetailLink = true,
  height = 200,
}: {
  showDetailLink?: boolean
  height?: number
}) {
  const riesgo = useRiesgoPais()
  const riesgoActual = useRiesgoPaisActual()

  const riesgoSeries = useMemo(
    () => [
      {
        id: 'riesgo',
        name: 'Riesgo país',
        type: 'area' as const,
        data: (riesgo.data ?? []).map((p) => ({ date: p.fecha, value: p.valor })),
      },
    ],
    [riesgo.data],
  )

  return (
    <DashboardPanel
      title="Riesgo país"
      panelKey="riesgo-pais-chart"
      description="Histórico (bps)"
      loading={riesgo.isLoading}
      error={riesgo.isError ? 'No se pudo cargar riesgo país' : null}
      empty={!riesgo.isLoading && !riesgo.isError && (riesgo.data?.length ?? 0) === 0}
      sourceName={ECONOMIA_SOURCES.riesgoPais.agency}
      sourceUrl={ECONOMIA_SOURCES.riesgoPais.url}
      updatedAt={
        riesgoActual.data?.fechaActualizacion ?? lastFechaValor(riesgo.data ?? [])?.fecha
      }
      actions={
        showDetailLink ? (
          <Link
            to="/economia/riesgo-pais"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
            {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
          >
            Detalle
          </Link>
        ) : undefined
      }
    >
      <TimeSeriesChart series={riesgoSeries} height={height} showLegend={false} />
    </DashboardPanel>
  )
}
