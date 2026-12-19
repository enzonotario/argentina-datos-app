import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'

interface YearSelectProps {
  year: number
  onChange: (year: number) => void
  min?: number
  max?: number
  id: string
}

/** Compact year picker used in holiday panels. */
export function YearSelect({
  year,
  onChange,
  min = 2011,
  max = new Date().getFullYear() + 1,
  id,
}: YearSelectProps) {
  const years: number[] = []
  for (let y = max; y >= min; y--) years.push(y)

  return (
    <label
      className="text-muted-foreground flex items-center gap-1.5 font-mono text-[10px] uppercase"
      htmlFor={id}
      {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
    >
      Año
      <select
        id={id}
        value={year}
        onChange={(e) => onChange(Number(e.target.value))}
        className="border-border bg-background text-foreground h-6 rounded-sm border px-1.5 font-mono text-[11px]"
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </label>
  )
}
