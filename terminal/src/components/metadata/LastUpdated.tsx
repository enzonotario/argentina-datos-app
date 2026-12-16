import { formatDate, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

interface LastUpdatedProps {
  date: string | Date
  className?: string
  showTime?: boolean
  /** Overrides date/datetime formatting (date-fns pattern). */
  pattern?: string
  label?: string
}

export function LastUpdated({
  date,
  className,
  showTime = false,
  pattern,
  label = 'Actualizado',
}: LastUpdatedProps) {
  const formatted = pattern
    ? formatDate(date, pattern)
    : showTime
      ? formatDateTime(date)
      : formatDate(date)

  return (
    <span className={cn('text-muted-foreground font-mono text-[10px]', className)}>
      {label} {formatted}
    </span>
  )
}
