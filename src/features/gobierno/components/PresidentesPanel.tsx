import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { PresidentesTimeline } from '@/features/gobierno/components/PresidentesTimeline'
import { usePresidentes } from '@/hooks/gobierno'
import { GOBIERNO_SOURCES } from '@/services/gobierno'

export const PRESIDENTES_PANEL_KEY = 'presidentes-mandatos'

/** Timeline of presidential terms from `GET /presidentes`. */
export function PresidentesPanel() {
  const query = usePresidentes()
  const list = query.data?.list ?? []

  return (
    <DashboardPanel
      title="Presidentes"
      panelKey={PRESIDENTES_PANEL_KEY}
      description="Inicio y fin de cada mandato"
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar los presidentes' : null}
      empty={!query.isLoading && !query.isError && list.length === 0}
      sourceName={query.data?.source.name ?? GOBIERNO_SOURCES.presidentes.name}
      sourceUrl={query.data?.source.url ?? GOBIERNO_SOURCES.presidentes.url}
      updatedAt={query.data?.updatedAt}
    >
      {list.length > 0 ? <PresidentesTimeline presidentes={list} /> : null}
    </DashboardPanel>
  )
}
