import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { useReservas } from '@/hooks/economia'
import { formatMillionScale } from '@/lib/format'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { ECONOMIA_SOURCES } from '@/services/economia'

export function ReservasChartPanel({
  showDetailLink = true,
  height = 200,
}: {
  showDetailLink?: boolean
  height?: number
}) {
  const reservas = useReservas()
  const lastReservas = reservas.data?.[reservas.data.length - 1]

  const reservasSeries = useMemo(
    () => [
      {
        id: 'reservas',
        name: 'Reservas (USD)',
        type: 'area' as const,
        data: (reservas.data ?? []).map((p) => ({ date: p.fecha, value: p.valor })),
      },
    ],
    [reservas.data],
  )

  return (
    <DashboardPanel
      title="Reservas"
      panelKey="reservas-chart"
      description="BCRA variable 1 · millones de USD"
      loading={reservas.isLoading}
      error={reservas.isError ? 'No se pudo cargar reservas' : null}
      empty={!reservas.isLoading && !reservas.isError && (reservas.data?.length ?? 0) === 0}
      sourceName={ECONOMIA_SOURCES.reservas.agency}
      sourceUrl={ECONOMIA_SOURCES.reservas.url}
      updatedAt={lastReservas?.fecha}
      actions={
        showDetailLink ? (
          <Link
            to="/economia/reservas"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
            {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
          >
            Detalle
          </Link>
        ) : undefined
      }
    >
      <TimeSeriesChart
        series={reservasSeries}
        height={height}
        showLegend={false}
        formatValue={formatMillionScale}
      />
    </DashboardPanel>
  )
}
