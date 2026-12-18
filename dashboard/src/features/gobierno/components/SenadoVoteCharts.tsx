import { useCallback, useMemo, type ReactNode } from 'react'
import { CountHeatmap, type CountHeatmapCell } from '@/components/charts/CountHeatmap'
import { Skeleton } from '@/components/ui/skeleton'
import { VoteStackedBarChart } from '@/features/gobierno/components/VoteStackedBarChart'
import {
  buildSenadorIndex,
  enrichSenadoVotes,
  groupVotes,
  presentVoteKeys,
  VOTE_LABELS,
  VOTE_KEYS,
  voteColor,
  type VoteKey,
} from '@/features/gobierno/lib/votes'
import { UNKNOWN_PROVINCIA } from '@/features/gobierno/lib/provincias'
import { useSenadoresList } from '@/hooks/gobierno'
import { escapeHtml, formatNumber } from '@/lib/format'
import type { ActaVotacion } from '@/types/gobierno'

interface SenadoVoteChartsProps {
  acta: ActaVotacion
}

function ChartBlock({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <figure className="min-w-0 space-y-1">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="text-muted-foreground font-mono text-[10px] tracking-wide uppercase">
          {title}
        </span>
        {description ? (
          <span className="text-muted-foreground truncate font-mono text-[9px]">
            {description}
          </span>
        ) : null}
      </figcaption>
      {children}
    </figure>
  )
}

const LABEL_BY_VOTE = new Map<string, VoteKey>(VOTE_KEYS.map((k) => [VOTE_LABELS[k], k]))

/**
 * Charts for one Senate acta: votes by provincia and by bloque (stacked),
 * bloque × voto heatmap and % voto by bloque. Provincia / bloque come from
 * the full senators list (historical mandates included) joined by name.
 */
export function SenadoVoteCharts({ acta }: SenadoVoteChartsProps) {
  const senadores = useSenadoresList({ activeOnly: false })

  const votes = useMemo(() => {
    if (!senadores.data) return []
    return enrichSenadoVotes(acta.votos, acta.fecha, buildSenadorIndex(senadores.data))
  }, [acta, senadores.data])

  const voteKeys = useMemo(() => presentVoteKeys(votes), [votes])
  const porProvincia = useMemo(() => groupVotes(votes, 'provincia'), [votes])
  const porBloque = useMemo(() => groupVotes(votes, 'bloque'), [votes])
  const unmatched = useMemo(
    () => votes.filter((v) => v.provincia === UNKNOWN_PROVINCIA).length,
    [votes],
  )

  const bloqueTotals = useMemo(
    () => new Map(porBloque.map((r) => [r.label, r.total])),
    [porBloque],
  )
  const heatCells = useMemo<CountHeatmapCell[]>(
    () =>
      porBloque.flatMap((row) =>
        voteKeys.map((k) => ({ x: VOTE_LABELS[k], y: row.label, value: row.counts[k] })),
      ),
    [porBloque, voteKeys],
  )
  const colorFor = useCallback(
    (cell: CountHeatmapCell) => voteColor(LABEL_BY_VOTE.get(cell.x) ?? 'otro'),
    [],
  )
  const maxFor = useCallback(
    (cell: CountHeatmapCell) => bloqueTotals.get(cell.y) ?? 1,
    [bloqueTotals],
  )
  const tooltipFor = useCallback(
    (cell: CountHeatmapCell) => {
      const total = bloqueTotals.get(cell.y) ?? 0
      const share = total ? (cell.value / total) * 100 : 0
      return `<b>${escapeHtml(cell.y)}</b><br/>${escapeHtml(cell.x)}: ${cell.value} de ${total} (${formatNumber(share, { maximumFractionDigits: 0 })}%)`
    },
    [bloqueTotals],
  )

  if (senadores.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-48 w-full" />
        ))}
      </div>
    )
  }

  if (senadores.isError || votes.length === 0) {
    return (
      <p className="text-muted-foreground text-xs">
        No se pudo cruzar la votación con la nómina de senadores.
      </p>
    )
  }

  const bloqueLabelWidth = 128

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 @2xl:grid-cols-2">
        <ChartBlock title="Voto por provincia" description={`${porProvincia.length} distritos`}>
          <VoteStackedBarChart rows={porProvincia} voteKeys={voteKeys} labelWidth={112} />
        </ChartBlock>
        <ChartBlock title="Voto por bloque" description={`${porBloque.length} bloques`}>
          <VoteStackedBarChart
            rows={porBloque}
            voteKeys={voteKeys}
            labelWidth={bloqueLabelWidth}
          />
        </ChartBlock>
        <ChartBlock title="Bloque × voto" description="intensidad = % del bloque">
          <CountHeatmap
            xLabels={voteKeys.map((k) => VOTE_LABELS[k])}
            yLabels={porBloque.map((r) => r.label)}
            cells={heatCells}
            colorFor={colorFor}
            maxFor={maxFor}
            tooltipFor={tooltipFor}
            yLabelWidth={bloqueLabelWidth}
            rowHeight={18}
          />
        </ChartBlock>
        <ChartBlock title="% de voto por bloque">
          <VoteStackedBarChart
            rows={porBloque}
            voteKeys={voteKeys}
            mode="percent"
            labelWidth={bloqueLabelWidth}
          />
        </ChartBlock>
      </div>
      {unmatched > 0 ? (
        <p className="text-muted-foreground font-mono text-[9px]">
          {unmatched} {unmatched === 1 ? 'voto sin' : 'votos sin'} provincia/bloque en la nómina.
        </p>
      ) : null}
    </div>
  )
}
