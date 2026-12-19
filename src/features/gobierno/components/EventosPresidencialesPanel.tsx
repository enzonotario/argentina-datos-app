import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { EventosPresidencialesChart } from '@/features/gobierno/components/EventosPresidencialesChart'
import { useEventosPresidenciales } from '@/hooks/gobierno'
import { GOBIERNO_SOURCES } from '@/services/gobierno'

export const EVENTOS_PRESIDENCIALES_PANEL_KEY = 'eventos-presidenciales'

interface EventosPresidencialesPanelProps {
  height?: number
}

/** Timeline of presidential elections and inaugurations. */
export function EventosPresidencialesPanel({
  height = 240,
}: EventosPresidencialesPanelProps) {
  const query = useEventosPresidenciales()
  const eventos = query.data?.eventos ?? []

  return (
    <DashboardPanel
      title="Eventos presidenciales"
      panelKey={EVENTOS_PRESIDENCIALES_PANEL_KEY}
      description="Elecciones y asunciones del Poder Ejecutivo"
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar los eventos presidenciales' : null}
      empty={!query.isLoading && !query.isError && eventos.length === 0}
      sourceName={query.data?.source.name ?? GOBIERNO_SOURCES.eventosPresidenciales.name}
      sourceUrl={query.data?.source.url ?? GOBIERNO_SOURCES.eventosPresidenciales.url}
      updatedAt={query.data?.updatedAt}
    >
      {eventos.length > 0 ? (
        <EventosPresidencialesChart eventos={eventos} height={height} />
      ) : null}
    </DashboardPanel>
  )
}
