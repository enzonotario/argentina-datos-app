import { KpiSlot } from '@/features/economia/components/KpiSlot'
import { useRiesgoPaisUltimo } from '@/hooks/economia'
import { formatDate } from '@/lib/format'
import { FINANZAS_ENDPOINTS } from '@/services/finanzas'

export const RIESGO_PAIS_ULTIMO_PANEL_KEY = 'riesgo-pais-ultimo'

/** Last published country-risk close (`/finanzas/indices/riesgo-pais/ultimo`). */
export function RiesgoPaisUltimoCard() {
  const query = useRiesgoPaisUltimo()

  return (
    <KpiSlot
      label="Riesgo país · último"
      panelKey={RIESGO_PAIS_ULTIMO_PANEL_KEY}
      loading={query.isLoading}
      error={query.isError}
      empty={!query.isLoading && !query.isError && query.data == null}
      value={query.data?.valor}
      unit="bps"
      footer={query.data ? formatDate(query.data.fecha) : '—'}
      sources={[{ name: 'ArgentinaDatos', url: FINANZAS_ENDPOINTS.riesgoPaisUltimo }]}
    />
  )
}
