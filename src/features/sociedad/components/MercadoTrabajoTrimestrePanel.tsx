import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import {
  GapBarChart,
  type GapBarItem,
  type GapBarTone,
} from '@/components/charts/GapBarChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { useActividad, useDesempleo, useEmpleo } from '@/hooks/sociedad'
import { formatNumber } from '@/lib/format'
import { numericPoints } from '@/services/sociedad'
import { displayScale } from '@/features/sociedad/lib/display'
import {
  formatQuarterId,
  previousYearQuarter,
  sharedLatestQuarter,
  valueInQuarter,
  type DatedValue,
} from '@/features/sociedad/lib/labor-quarter'
import type { SeriesBundle } from '@/types/sociedad'

interface SeriesSpec {
  label: string
  bundle: SeriesBundle | undefined
  barTone: GapBarTone
  /** Down is an improvement (desocupación). */
  invert: boolean
}

function formatSignedPp(value: number): string {
  const text = formatNumber(Math.abs(value), {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  })
  if (value > 0) return `+${text} pp`
  if (value < 0) return `−${text} pp`
  return `${text} pp`
}

function buildItem(
  spec: SeriesSpec,
  quarter: string,
  previous: string | null,
): GapBarItem | null {
  const points = numericPoints(spec.bundle?.points ?? [])
  const current = valueInQuarter(points, quarter)
  if (!current) return null
  const scale = displayScale(spec.bundle)
  const value = current.value * scale
  const prior = previous ? valueInQuarter(points, previous) : null
  const delta = prior ? (current.value - prior.value) * scale : null
  const improved =
    delta == null || delta === 0 ? null : spec.invert ? delta < 0 : delta > 0
  return {
    label: spec.label,
    value,
    note: delta == null ? null : formatSignedPp(delta),
    noteTone: improved == null ? 'muted' : improved ? 'positive' : 'negative',
    barTone: spec.barTone,
    detail:
      delta == null
        ? formatQuarterId(quarter)
        : `${formatQuarterId(quarter)} vs ${formatQuarterId(previous ?? '')}`,
  }
}

/** Latest EPH quarter: unemployment, employment and participation, with YoY deltas. */
export function MercadoTrabajoTrimestrePanel() {
  const desempleo = useDesempleo()
  const empleo = useEmpleo()
  const actividad = useActividad()

  const model = useMemo(() => {
    const specs: SeriesSpec[] = [
      {
        label: 'Desocupación',
        bundle: desempleo.data,
        barTone: 'series-1',
        invert: true,
      },
      { label: 'Empleo', bundle: empleo.data, barTone: 'series-2', invert: false },
      { label: 'Actividad', bundle: actividad.data, barTone: 'series-3', invert: false },
    ]
    const groups: DatedValue[][] = specs.map((spec) =>
      numericPoints(spec.bundle?.points ?? []),
    )
    const quarter = sharedLatestQuarter(groups)
    const previous = quarter ? previousYearQuarter(quarter) : null
    const items = quarter
      ? specs.flatMap((spec) => {
          const item = buildItem(spec, quarter, previous)
          return item ? [item] : []
        })
      : []
    let updatedAt: string | undefined
    if (quarter) {
      for (const points of groups) {
        const point = valueInQuarter(points, quarter)
        if (point && (!updatedAt || point.date > updatedAt)) updatedAt = point.date
      }
    }
    return { items, quarter, previous, updatedAt }
  }, [desempleo.data, empleo.data, actividad.data])

  const queries = [desempleo, empleo, actividad]
  const loading = queries.some((query) => query.isLoading) && model.items.length === 0
  const error =
    model.items.length === 0 && queries.every((query) => query.isError)
      ? 'No se pudieron cargar las series de empleo'
      : null

  const quarterLabel = model.quarter ? formatQuarterId(model.quarter) : null
  const previousLabel = model.previous ? formatQuarterId(model.previous) : null
  const description = quarterLabel
    ? `${quarterLabel} · desocupación, tasa de empleo y tasa de actividad. Δ vs ${previousLabel ?? 'el año anterior'}.`
    : 'Desocupación, tasa de empleo y tasa de actividad. Δ vs el mismo trimestre del año anterior.'

  return (
    <DashboardPanel
      title="Mercado de trabajo (último trimestre)"
      description={description}
      loading={loading}
      error={error}
      empty={!loading && !error && model.items.length === 0}
      sourceName="datos.gob.ar"
      sourceUrl={desempleo.data?.meta.apiUrl}
      updatedAt={model.updatedAt}
      actions={
        <Link
          to="/sociedad/empleo"
          className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
        >
          Detalle
        </Link>
      }
    >
      <GapBarChart items={model.items} height={168} />
      <p className="text-muted-foreground mt-1 font-mono text-[10px] leading-snug">
        En desocupación, bajar es mejor. En empleo y actividad, subir es mejor.
      </p>
    </DashboardPanel>
  )
}
