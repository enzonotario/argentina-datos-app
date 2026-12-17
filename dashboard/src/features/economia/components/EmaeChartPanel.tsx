import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { useEmae } from '@/hooks/economia'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { ECONOMIA_SOURCES } from '@/services/economia'

export function EmaeChartPanel({
  showDetailLink = true,
  height = 200,
}: {
  showDetailLink?: boolean
  height?: number
}) {
  const emae = useEmae()
  const lastEmae = (() => {
    const pts = emae.data ?? []
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i]
      if (p?.value != null) return p
    }
    return null
  })()

  const emaeSeries = useMemo(
    () => [
      {
        id: 'emae',
        name: 'EMAE desest.',
        type: 'line' as const,
        data: (emae.data ?? [])
          .filter((p) => p.value != null)
          .map((p) => ({ date: p.date, value: p.value as number })),
      },
    ],
    [emae.data],
  )

  return (
    <DashboardPanel
      title="EMAE"
      description="Nivel desestacionalizado · base 2004"
      loading={emae.isLoading}
      error={emae.isError ? 'No se pudo cargar EMAE' : null}
      empty={!emae.isLoading && !emae.isError && emaeSeries[0]!.data.length === 0}
      sourceName={ECONOMIA_SOURCES.emae.agency}
      sourceUrl={ECONOMIA_SOURCES.emae.url}
      updatedAt={lastEmae?.date}
      actions={
        showDetailLink ? (
          <Link
            to="/economia/actividad-economica"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
            {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
          >
            Detalle
          </Link>
        ) : undefined
      }
    >
      <TimeSeriesChart series={emaeSeries} height={height} showLegend={false} />
    </DashboardPanel>
  )
}
