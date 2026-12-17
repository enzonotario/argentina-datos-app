import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Badge } from '@/components/ui/badge'
import { VoteResultBar } from '@/features/gobierno/components/VoteResultBar'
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

  const breakdown = useMemo(() => {
    if (!acta) return [] as Array<[string, number]>
    const counts = new Map<string, number>()
    for (const v of acta.votos) {
      counts.set(v.voto, (counts.get(v.voto) ?? 0) + 1)
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])
  }, [acta])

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
        <div className="text-muted-foreground flex flex-wrap gap-2 font-mono text-[10px]">
          {breakdown.map(([voto, n]) => (
            <span key={voto}>
              {voto}: {n}
            </span>
          ))}
        </div>
      </div>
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
