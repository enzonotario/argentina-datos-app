import { useMemo, useState } from 'react'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ConfianzaGobiernoChart, type ConfianzaModo } from '@/features/gobierno/components/ConfianzaGobiernoChart'
import { mandatosEnSerie } from '@/features/gobierno/lib/mandatos'
import { useConfianzaGobierno, usePresidentes } from '@/hooks/gobierno'

export const CONFIANZA_GOBIERNO_PANEL_KEY = 'confianza-gobierno'

const TABS = [
  { id: 'cronologico', label: 'Cronológico' },
  { id: 'alineado', label: 'Mandatos alineados' },
]

/** Monthly government confidence index with presidential terms. */
export function ConfianzaGobiernoPanel() {
  const query = useConfianzaGobierno()
  const presidentes = usePresidentes()
  const [modo, setModo] = useState<ConfianzaModo>('cronologico')
  const series = useMemo(() => query.data?.series ?? [], [query.data])
  const mandatos = useMemo(
    () => mandatosEnSerie(presidentes.data?.list ?? [], series.map((p) => p.fecha)),
    [presidentes.data, series],
  )

  return (
    <DashboardPanel
      title="Índice de confianza en el gobierno"
      panelKey={CONFIANZA_GOBIERNO_PANEL_KEY}
      description={
        modo === 'alineado'
          ? 'Cada curva empieza en el mes 0 del mandato'
          : 'ICG mensual con bandas por mandato presidencial'
      }
      loading={query.isLoading}
      error={query.isError ? 'No se pudo cargar el índice de confianza' : null}
      empty={!query.isLoading && !query.isError && series.length === 0}
      sourceName={query.data?.source.name}
      sourceUrl={query.data?.source.url}
      updatedAt={query.data?.updatedAt}
      tabs={TABS}
      activeTab={modo}
      onTabChange={(id) => setModo(id as ConfianzaModo)}
    >
      {series.length > 0 ? (
        <ConfianzaGobiernoChart series={series} mandatos={mandatos} modo={modo} height={380} />
      ) : null}
    </DashboardPanel>
  )
}
