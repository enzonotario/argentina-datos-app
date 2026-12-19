import { PersonAvatar } from '@/components/PersonAvatar'
import { formatDate } from '@/lib/format'
import type { Presidente } from '@/types/gobierno'

interface PresidentesTimelineProps {
  presidentes: readonly Presidente[]
}

function yearValue(iso: string): number {
  const date = new Date(`${iso}T00:00:00`)
  const start = new Date(date.getFullYear(), 0, 0)
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86_400_000)
  return date.getFullYear() + dayOfYear / 365
}

/** Mandate bars with portraits from each president's `imagen` field. */
export function PresidentesTimeline({ presidentes }: PresidentesTimelineProps) {
  const rows = [...presidentes]
    .filter((p) => p.inicio)
    .map((p) => {
      const start = yearValue(p.inicio)
      const endIso = p.fin ?? new Date().toISOString().slice(0, 10)
      return { ...p, start, end: yearValue(endIso), endIso }
    })
    .reverse()

  const years = rows.flatMap((r) => [r.start, r.end])
  const min = years.length ? Math.floor((Math.min(...years) - 2) / 10) * 10 : 1860
  const max = years.length ? Math.ceil((Math.max(...years) + 2) / 10) * 10 : 2030
  const span = max - min || 1

  return (
    <div className="space-y-1">
      <div className="text-muted-foreground flex justify-between font-mono text-[10px]">
        <span>{min}</span>
        <span>Año</span>
        <span>{max}</span>
      </div>
      <div className="max-h-[36rem] space-y-1 overflow-y-auto pr-1">
        {rows.map((row) => {
          const left = ((row.start - min) / span) * 100
          const width = Math.max(0.6, ((row.end - row.start) / span) * 100)
          return (
            <div key={`${row.nombre}-${row.inicio}`} className="flex items-center gap-2">
              <PersonAvatar name={row.nombre} src={row.imagen} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[11px] font-medium">{row.nombre}</span>
                  <span className="text-muted-foreground shrink-0 font-mono text-[10px]">
                    {formatDate(row.inicio, 'yyyy')}–{row.fin ? formatDate(row.fin, 'yyyy') : 'hoy'}
                  </span>
                </div>
                <div className="bg-muted relative mt-0.5 h-1.5 overflow-hidden rounded-sm">
                  <div
                    className="bg-chart-1 absolute top-0 h-full rounded-sm"
                    style={{ left: `${left}%`, width: `${width}%` }}
                    title={`${row.partido} · ${row.inicio} → ${row.fin ?? 'actualidad'}`}
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
