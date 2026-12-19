import {
  formatCompact,
  formatCurrency,
  formatMillionScale,
  formatNumber,
  formatPercent,
  formatPresupuestoMillones,
} from '@/lib/format'
import { cn } from '@/lib/utils'

export type MetricFormat =
  | 'number'
  | 'compact'
  | 'percent'
  | 'currency'
  | 'millionScale'
  | 'presupuestoMillones'

interface MetricValueProps {
  value: number
  format?: MetricFormat
  currency?: string
  unit?: string
  className?: string
  asRatio?: boolean
}

export function MetricValue({
  value,
  format = 'number',
  currency = 'ARS',
  unit,
  className,
  asRatio = false,
}: MetricValueProps) {
  let text: string
  switch (format) {
    case 'compact':
      text = formatCompact(value)
      break
    case 'millionScale':
      text = formatMillionScale(value)
      break
    case 'presupuestoMillones':
      text = formatPresupuestoMillones(value)
      break
    case 'percent':
      text = formatPercent(value, asRatio)
      break
    case 'currency':
      text = formatCurrency(value, currency)
      break
    default:
      text = formatNumber(value)
  }

  return (
    <span
      className={cn(
        'font-mono text-lg leading-none font-medium tabular-nums',
        className,
      )}
    >
      {text}
      {unit && format !== 'percent' && format !== 'currency' ? (
        <span className="text-muted-foreground ml-1 text-xs font-normal">{unit}</span>
      ) : null}
    </span>
  )
}
