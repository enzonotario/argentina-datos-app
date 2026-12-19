import { formatChange } from '@/lib/format'
import { cn } from '@/lib/utils'

interface MetricChangeProps {
  value: number
  asPercent?: boolean
  asRatio?: boolean
  className?: string
  /** Invert colors (e.g. for rates where down is good) */
  invert?: boolean
  /** Appended after the formatted value, e.g. `pb`. */
  suffix?: string
  /** When set, replaces the default `formatChange` output. */
  formatted?: string
}

export function MetricChange({
  value,
  asPercent = true,
  asRatio = false,
  className,
  invert = false,
  suffix,
  formatted,
}: MetricChangeProps) {
  const positive = invert ? value < 0 : value > 0
  const negative = invert ? value > 0 : value < 0

  return (
    <span
      className={cn(
        'inline-flex items-center rounded px-1 py-0.5 font-mono text-[10px] tabular-nums',
        positive && 'bg-positive/15 text-positive',
        negative && 'bg-negative/15 text-negative',
        !positive && !negative && 'bg-muted text-muted-foreground',
        className,
      )}
    >
      {formatted ?? formatChange(value, { asPercent, asRatio })}
      {suffix ? ` ${suffix}` : null}
    </span>
  )
}
