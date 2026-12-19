import { cn } from '@/lib/utils'
import type { Feriado } from '@/types/feriados'

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]
const WEEKDAYS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá']

const TIPO_CLASS: Record<string, string> = {
  inamovible: 'bg-chart-3 text-white',
  trasladable: 'bg-chart-1 text-white',
  puente: 'bg-chart-2 text-white',
}

interface FeriadosCalendarProps {
  year: number
  feriados: readonly Feriado[]
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

function isoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** Twelve-month holiday calendar colored by holiday type. */
export function FeriadosCalendar({ year, feriados }: FeriadosCalendarProps) {
  const byDate = new Map(feriados.map((f) => [f.fecha, f]))
  const today = new Date()
  const todayIso = isoDate(today.getFullYear(), today.getMonth(), today.getDate())

  return (
    <div className="space-y-2">
      <div className="text-muted-foreground flex flex-wrap gap-3 font-mono text-[10px]">
        <span className="inline-flex items-center gap-1">
          <span className="bg-chart-3 size-2 rounded-sm" /> Inamovible
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="bg-chart-1 size-2 rounded-sm" /> Trasladable
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="bg-chart-2 size-2 rounded-sm" /> Puente
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {MONTHS.map((label, month) => {
          const firstWeekday = new Date(year, month, 1).getDay()
          const total = daysInMonth(year, month)
          const cells: Array<number | null> = [
            ...Array.from({ length: firstWeekday }, () => null),
            ...Array.from({ length: total }, (_, i) => i + 1),
          ]
          return (
            <div key={label} className="min-w-0">
              <div className="mb-1 font-mono text-[10px] font-medium tracking-wider uppercase">
                {label}
              </div>
              <div className="grid grid-cols-7 gap-px">
                {WEEKDAYS.map((d) => (
                  <div
                    key={d}
                    className="text-muted-foreground py-0.5 text-center font-mono text-[9px]"
                  >
                    {d}
                  </div>
                ))}
                {cells.map((day, i) => {
                  if (day == null) return <div key={`e-${i}`} />
                  const iso = isoDate(year, month, day)
                  const feriado = byDate.get(iso)
                  const weekend = new Date(year, month, day).getDay() % 6 === 0
                  return (
                    <div
                      key={iso}
                      title={feriado ? `${feriado.nombre} · ${feriado.tipo}` : iso}
                      className={cn(
                        'flex h-6 items-center justify-center rounded-sm font-mono text-[10px] tabular-nums',
                        weekend && !feriado && 'text-muted-foreground bg-muted/50',
                        feriado && (TIPO_CLASS[feriado.tipo] ?? 'bg-primary text-primary-foreground'),
                        iso === todayIso && 'ring-chart-5 ring-1',
                      )}
                    >
                      {day}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
