import { cn } from '@/lib/utils'

interface VoteResultBarProps {
  afirmativos: number
  negativos: number
  abstenciones: number
  ausentes?: number
  className?: string
  showLabels?: boolean
}

export function VoteResultBar({
  afirmativos,
  negativos,
  abstenciones,
  ausentes = 0,
  className,
  showLabels = false,
}: VoteResultBarProps) {
  const total = afirmativos + negativos + abstenciones + ausentes
  if (total <= 0) {
    return <span className="text-muted-foreground font-mono text-[10px]">—</span>
  }

  const pct = (n: number) => `${((n / total) * 100).toFixed(1)}%`

  return (
    <div className={cn('min-w-[88px] space-y-0.5', className)}>
      <div className="bg-muted flex h-1.5 overflow-hidden rounded-sm">
        {afirmativos > 0 ? (
          <span
            className="bg-emerald-600 dark:bg-emerald-500"
            style={{ width: pct(afirmativos) }}
            title={`Afirmativos ${afirmativos}`}
          />
        ) : null}
        {negativos > 0 ? (
          <span
            className="bg-red-600 dark:bg-red-500"
            style={{ width: pct(negativos) }}
            title={`Negativos ${negativos}`}
          />
        ) : null}
        {abstenciones > 0 ? (
          <span
            className="bg-amber-500"
            style={{ width: pct(abstenciones) }}
            title={`Abstenciones ${abstenciones}`}
          />
        ) : null}
        {ausentes > 0 ? (
          <span
            className="bg-zinc-400 dark:bg-zinc-600"
            style={{ width: pct(ausentes) }}
            title={`Ausentes ${ausentes}`}
          />
        ) : null}
      </div>
      {showLabels ? (
        <div className="text-muted-foreground flex justify-between font-mono text-[9px] tabular-nums">
          <span className="text-emerald-700 dark:text-emerald-400">{afirmativos}</span>
          <span className="text-red-700 dark:text-red-400">{negativos}</span>
          <span>{abstenciones}</span>
        </div>
      ) : null}
    </div>
  )
}
