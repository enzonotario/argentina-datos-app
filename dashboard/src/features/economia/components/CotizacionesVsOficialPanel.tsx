import { useMemo, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { DolarVsOficialChart } from '@/components/charts/DolarVsOficialChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { toDolarSpreadRows } from '@/features/economia/lib/dolar-spread'
import { useDolaresActual } from '@/hooks/economia'
import { ECONOMIA_ENDPOINTS } from '@/services/economia'

interface CotizacionesVsOficialPanelProps {
  actions?: ReactNode
}

export function CotizacionesVsOficialPanel({ actions }: CotizacionesVsOficialPanelProps) {
  const query = useDolaresActual()
  const rows = useMemo(() => toDolarSpreadRows(query.data ?? []), [query.data])
  const updatedAt = useMemo(() => {
    let newest: string | undefined
    for (const row of rows) {
      if (!row.fechaActualizacion) continue
      if (!newest || row.fechaActualizacion > newest) newest = row.fechaActualizacion
    }
    return newest
  }, [rows])

  return (
    <DashboardPanel
      title="Cotizaciones vs. oficial"
      description="Cada flecha sale del oficial y llega al precio de venta. El texto es la brecha."
      loading={query.isLoading}
      error={query.isError ? 'No se pudo cargar cotizaciones' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="DolarApi"
      sourceUrl={ECONOMIA_ENDPOINTS.dolaresActual}
      updatedAt={updatedAt}
      updatedAtLabel="act."
      updatedAtPattern="dd/MM HH:mm"
      actions={
        actions ?? (
          <Link
            to="/economia/tipo-de-cambio"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
          >
            Detalle
          </Link>
        )
      }
    >
      <DolarVsOficialChart rows={rows} />
    </DashboardPanel>
  )
}
