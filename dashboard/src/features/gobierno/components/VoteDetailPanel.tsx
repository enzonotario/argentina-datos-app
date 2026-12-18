import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Badge } from '@/components/ui/badge'
import { SenadoVoteCharts } from '@/features/gobierno/components/SenadoVoteCharts'
import { VoteResultBar } from '@/features/gobierno/components/VoteResultBar'
import { useChartThemeTokens } from '@/lib/chart-theme'
import {
  isDarkTheme,
  VOTE_KEYS,
  VOTE_LABELS,
  voteColor,
  voteKey,
  type VoteKey,
} from '@/features/gobierno/lib/votes'
import { formatDate } from '@/lib/format'
import type { ActaVotacion } from '@/types/gobierno'

interface VoteDetailPanelProps {
  acta: ActaVotacion | null
  sourceName?: string
  sourceUrl?: string
}

export function VoteDetailPanel({ acta, sourceName, sourceUrl }: VoteDetailPanelProps) {
  const columns = useMemo<ColumnDef<{ nombre: string; voto: string }>[]>(
    () => [
      { accessorKey: 'nombre', header: 'Legislador' },
      {
        accessorKey: 'voto',
        header: 'Voto',
        cell: ({ getValue }) => {
          const voto = getValue<string>()
          const tone =
            voto === 'afirmativo'
              ? 'border-emerald-600/40 text-emerald-700 dark:text-emerald-400'
              : voto === 'negativo'
                ? 'border-red-600/40 text-red-700 dark:text-red-400'
                : ''
          return (
            <Badge variant="outline" className={`font-mono text-[9px] ${tone}`}>
              {voto}
            </Badge>
          )
        },
      },
    ],
    [],
  )

  // Re-render swatches when the theme flips.
  const { tick } = useChartThemeTokens()
  const breakdown = useMemo(() => {
    void tick
    if (!acta) return [] as Array<{ key: VoteKey; count: number; color: string }>
    const counts = new Map<VoteKey, number>()
    for (const v of acta.votos) {
      const key = voteKey(v.voto)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    const dark = isDarkTheme()
    return VOTE_KEYS.filter((k) => counts.has(k)).map((key) => ({
      key,
      count: counts.get(key) ?? 0,
      color: voteColor(key, dark),
    }))
  }, [acta, tick])

  if (!acta) {
    return (
      <DashboardPanel
        title="Detalle"
        description="Seleccioná una votación"
        empty
        emptyMessage="Sin votación seleccionada"
        sourceName={sourceName}
        sourceUrl={sourceUrl}
      />
    )
  }

  return (
    <DashboardPanel
      title="Detalle de votación"
      description={`${acta.camara === 'diputados' ? 'Diputados' : 'Senado'} · ${formatDate(acta.fecha)}`}
      sourceName={sourceName}
      sourceUrl={sourceUrl}
      updatedAt={acta.fecha}
      contentClassName="space-y-3"
    >
      <div className="space-y-2">
        <p className="text-xs leading-snug">{acta.titulo}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="font-mono text-[10px]">
            {acta.resultado}
          </Badge>
          <VoteResultBar
            className="min-w-[140px] flex-1"
            afirmativos={acta.afirmativos}
            negativos={acta.negativos}
            abstenciones={acta.abstenciones}
            ausentes={acta.ausentes}
            showLabels
          />
        </div>
        <ul className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px]">
          {breakdown.map(({ key, count, color }) => (
            <li key={key} className="flex items-center gap-1.5">
              <span
                className="size-2 shrink-0 rounded-sm"
                style={{ backgroundColor: color }}
                aria-hidden
              />
              {VOTE_LABELS[key]}
              <span className="text-foreground tabular-nums">{count}</span>
            </li>
          ))}
        </ul>
      </div>
      {acta.camara === 'senado' && acta.votos.length > 0 ? (
        <div className="@container">
          <SenadoVoteCharts acta={acta} />
        </div>
      ) : null}
      {acta.votos.length > 0 ? (
        <div className="max-h-72 overflow-auto">
          <DashboardTable
            data={acta.votos}
            columns={columns}
            initialSorting={[{ id: 'nombre', desc: false }]}
          />
        </div>
      ) : (
        <p className="text-muted-foreground text-xs">Sin detalle de votos individuales.</p>
      )}
    </DashboardPanel>
  )
}
