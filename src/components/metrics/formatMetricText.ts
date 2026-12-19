import {
  formatCompact,
  formatCurrency,
  formatMillionScale,
  formatNumber,
  formatPercent,
  formatPresupuestoMillones,
} from '@/lib/format'
import type { MetricFormat } from '@/components/metrics/MetricValue'

export interface FormatMetricTextOptions {
  format?: MetricFormat
  currency?: string
  unit?: string
  asRatio?: boolean
}

/** Plain-text metric value matching MetricValue (unit included when applicable). */
export function formatMetricText(
  value: number,
  {
    format = 'number',
    currency = 'ARS',
    unit,
    asRatio = false,
  }: FormatMetricTextOptions = {},
): string {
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

  if (unit && format !== 'percent' && format !== 'currency') {
    return `${text} ${unit}`
  }
  return text
}
