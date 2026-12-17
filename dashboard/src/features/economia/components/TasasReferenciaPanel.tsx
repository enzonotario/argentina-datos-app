import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { useBcraMonetarioBundle } from '@/hooks/economia'
import {
  BCRA_MONETARIA_VARS,
  ECONOMIA_ENDPOINTS,
  ECONOMIA_SOURCES,
} from '@/services/economia'
import type { BcraMonetariaKey } from '@/types/economia'

const RATE_KEYS = [
  'badlar',
  'tamar',
  'depositos30d',
] as const satisfies readonly BcraMonetariaKey[]

interface TasasReferenciaPanelProps {
  /** Replaces the default link to Monetario. Pass `null` on that page. */
  actions?: ReactNode
  chartHeight?: number
}

/** Latest BADLAR, TAMAR and 30-day deposit rate, ranked. */
export function TasasReferenciaPanel({
  actions,
  chartHeight = 168,
}: TasasReferenciaPanelProps = {}) {
  const { byKey } = useBcraMonetarioBundle()
  const points = RATE_KEYS.map((key) => {
    const query = byKey[key]
    const last = query.data?.at(-1)
    return {
      label: BCRA_MONETARIA_VARS[key].shortLabel,
      value: last?.valor,
      fecha: last?.fecha,
      isLoading: query.isLoading,
      isError: query.isError,
    }
  })
  const ready = points.filter(
    (point): point is typeof point & { value: number } =>
      point.value != null && Number.isFinite(point.value),
  )
  const best = ready.reduce(
    (max, point) => Math.max(max, point.value),
    Number.NEGATIVE_INFINITY,
  )
  const items = [...ready]
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, 'es'))
    .map((point) => ({
      label: point.label,
      value: point.value,
      highlight: point.value === best,
    }))
  let updatedAt: string | undefined
  for (const point of ready) {
    if (point.fecha && (!updatedAt || point.fecha > updatedAt)) updatedAt = point.fecha
  }
  const loading = items.length === 0 && points.some((point) => point.isLoading)
  const error = items.length === 0 && points.every((point) => point.isError)

  return (
    <DashboardPanel
      title="Tasas hoy"
      description="Último valor de BADLAR, TAMAR y depósitos a 30 días, en % TNA."
      loading={loading}
      error={error ? 'No se pudieron cargar las tasas' : null}
      empty={!loading && !error && items.length === 0}
      sourceName={ECONOMIA_SOURCES.monetario.agency}
      sourceUrl={ECONOMIA_ENDPOINTS.bcraMonetarias}
      updatedAt={updatedAt}
      actions={
        actions !== undefined ? (
          actions
        ) : (
          <Link
            to="/economia/monetario"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
          >
            Detalle
          </Link>
        )
      }
    >
      <HorizontalBarChart items={items} unit="%" height={chartHeight} />
    </DashboardPanel>
  )
}
