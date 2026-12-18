import { useCallback, useMemo } from 'react'
import { CountHeatmap, type CountHeatmapCell } from '@/components/charts/CountHeatmap'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { DashboardCell, DashboardRow } from '@/components/layout/DashboardGrid'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import {
  buildProvinciaBloqueMatrix,
  countByProvincia,
  OTHER_BLOQUES_LABEL,
  type CompositionMember,
} from '@/features/gobierno/lib/composition'
import { escapeHtml, formatNumber } from '@/lib/format'

/** Stable panel keys; mirrored in the search index (`registerBlocks`). */
const COMPOSITION_PANEL_KEYS = {
  provincia: 'distribucion-provincia',
  matriz: 'matriz-provincia-bloque',
} as const

const TOP_BLOQUES = 8

interface ChamberCompositionPanelsProps {
  members: CompositionMember[]
  /** Plural noun for tooltips/descriptions, e.g. "diputados". */
  memberNoun: string
  loading?: boolean
  error?: string | null
  sourceName: string
  sourceUrl?: string
  updatedAt?: string
}

const countFormatter = (n: number) => formatNumber(n, { maximumFractionDigits: 0 })

/**
 * Members per provincia (bars) and provincia × bloque matrix (heatmap) for one
 * chamber. Shared by Diputados and Senadores.
 */
export function ChamberCompositionPanels({
  members,
  memberNoun,
  loading,
  error,
  sourceName,
  sourceUrl,
  updatedAt,
}: ChamberCompositionPanelsProps) {
  const porProvincia = useMemo(() => countByProvincia(members), [members])
  const matrix = useMemo(() => buildProvinciaBloqueMatrix(members, TOP_BLOQUES), [members])

  const barItems = useMemo(
    () => porProvincia.map((p) => ({ label: p.provincia, value: p.cantidad })),
    [porProvincia],
  )
  const heatCells = useMemo<CountHeatmapCell[]>(
    () => matrix.cells.map((c) => ({ x: c.bloque, y: c.provincia, value: c.cantidad })),
    [matrix],
  )
  const provinciaTotals = useMemo(
    () => new Map(porProvincia.map((p) => [p.provincia, p.cantidad])),
    [porProvincia],
  )

  const tooltipFor = useCallback(
    (cell: CountHeatmapCell) => {
      const total = provinciaTotals.get(cell.y) ?? 0
      const otros =
        cell.x === OTHER_BLOQUES_LABEL && matrix.otros.length > 0
          ? `<br/><span style="opacity:.7">${matrix.otros.length} bloques agrupados</span>`
          : ''
      return [
        `<b>${escapeHtml(cell.y)}</b>`,
        escapeHtml(cell.x),
        `${countFormatter(cell.value)} de ${countFormatter(total)} ${escapeHtml(memberNoun)}${otros}`,
      ].join('<br/>')
    },
    [matrix.otros.length, memberNoun, provinciaTotals],
  )

  const empty = !loading && !error && members.length === 0
  const common = { loading, error, empty, sourceName, sourceUrl, updatedAt }

  return (
    <DashboardRow>
      <DashboardCell span={5}>
        <DashboardPanel
          title="Distribución por provincia"
          panelKey={COMPOSITION_PANEL_KEYS.provincia}
          description={`${porProvincia.length || '—'} distritos · ${members.length || '—'} ${memberNoun}`}
          {...common}
        >
          <HorizontalBarChart
            items={barItems}
            unit=""
            labelWidth={120}
            valueFormatter={countFormatter}
          />
        </DashboardPanel>
      </DashboardCell>
      <DashboardCell span={7}>
        <DashboardPanel
          title="Matriz provincia × bloque"
          panelKey={COMPOSITION_PANEL_KEYS.matriz}
          description={
            matrix.otros.length > 0
              ? `${TOP_BLOQUES} bloques principales + Otros (${matrix.otros.length})`
              : `${matrix.bloques.length} bloques`
          }
          {...common}
        >
          <CountHeatmap
            xLabels={matrix.bloques}
            yLabels={matrix.provincias}
            cells={heatCells}
            tooltipFor={tooltipFor}
            yLabelWidth={120}
          />
        </DashboardPanel>
      </DashboardCell>
    </DashboardRow>
  )
}
