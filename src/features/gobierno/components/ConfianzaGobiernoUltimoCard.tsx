import { MetricCard } from '@/components/metrics/MetricCard'
import { useConfianzaGobiernoUltimo } from '@/hooks/gobierno'
import { formatDate, formatNumber } from '@/lib/format'
import { GOBIERNO_SOURCES } from '@/services/gobierno'

export const CONFIANZA_GOBIERNO_ULTIMO_PANEL_KEY = 'confianza-gobierno-ultimo'

/** Latest ICG reading for `GET /politica/indices/confianza-gobierno/ultimo`. */
export function ConfianzaGobiernoUltimoCard() {
  const query = useConfianzaGobiernoUltimo()
  const ultimo = query.data?.ultimo
  const footer = query.isError
    ? 'Error de fuente'
    : ultimo
      ? formatDate(ultimo.fecha, 'MMMM yyyy')
      : query.isLoading
        ? 'Cargando…'
        : 'Sin datos'

  return (
    <MetricCard
      label="ICG · último"
      panelKey={CONFIANZA_GOBIERNO_ULTIMO_PANEL_KEY}
      value={ultimo?.valor ?? 0}
      change={ultimo?.variacion}
      changeAsPercent
      changeAsRatio
      footer={
        ultimo
          ? `${footer} · ${formatNumber(ultimo.valor, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`
          : footer
      }
      footerTitle={footer}
      sources={[query.data?.source ?? GOBIERNO_SOURCES.confianzaGobiernoUltimo]}
    />
  )
}
