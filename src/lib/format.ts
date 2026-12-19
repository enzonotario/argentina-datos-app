import {
  differenceInCalendarDays,
  format as formatDateFns,
  isValid,
  parseISO,
} from 'date-fns'
import { es } from 'date-fns/locale'

const numberFormatter = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 2,
})

const compactFormatter = new Intl.NumberFormat('es-AR', {
  notation: 'compact',
  maximumFractionDigits: 2,
})

const percentFormatter = new Intl.NumberFormat('es-AR', {
  style: 'percent',
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
})

const currencyFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
})

/** KPIs whose latest point is older than this look stale/discontinued. */
export const STALE_DATA_DAYS = 90

export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  if (!Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 2,
    ...options,
  }).format(value)
}

export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return compactFormatter.format(value)
}

/**
 * Axis/tooltip compact labels in es-AR style: "15 M", "1,4 B", "1.500".
 * Prefer B for ≥1e9 so fiscal charts stay readable (Intl often stays on "M").
 * Thousands stay in full ("1.500", not "1,5 k"): prices like the dollar live there.
 */
export function formatAxisCompact(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 1e9) return `${sign}${formatNumber(abs / 1e9)} B`
  if (abs >= 1e6) return `${sign}${formatNumber(abs / 1e6)} M`
  if (abs >= 1e3) return `${sign}${formatNumber(abs, { maximumFractionDigits: 0 })}`
  return formatNumber(value)
}

/** ARS price labels for axes/tooltips: "$1.500", "$1.457,5". */
export function formatArsPrice(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const digits = Math.abs(value) >= 100 ? 1 : 2
  const sign = value < 0 ? '-' : ''
  return `${sign}$${formatNumber(Math.abs(value), { maximumFractionDigits: digits })}`
}

/**
 * Format values already expressed in millions (BCRA `unidadExpresion` "En millones de …").
 * es-AR short scale: mil millones = "mil M", billón (10^12 of the currency) = "B".
 * Pair with a bare currency unit ("ARS" / "USD") — never another "M".
 */
export function formatMillionScale(valueInMillions: number): string {
  if (!Number.isFinite(valueInMillions)) return '—'
  const abs = Math.abs(valueInMillions)
  const sign = valueInMillions < 0 ? '-' : ''
  if (abs >= 1e6) return `${sign}${formatNumber(abs / 1e6)} B`
  if (abs >= 1e3) return `${sign}${formatNumber(abs / 1e3)} mil M`
  return `${sign}${formatNumber(abs)} M`
}

/**
 * National-budget amounts already in millions of pesos.
 * ≥ 1.000.000 M → "123,5 B" (billones = millones de millones).
 * Smaller values stay in millones: "391.414 M". Never "mil M".
 */
export function formatPresupuestoMillones(valueInMillions: number): string {
  if (!Number.isFinite(valueInMillions)) return '—'
  const abs = Math.abs(valueInMillions)
  const sign = valueInMillions < 0 ? '-' : ''
  if (abs >= 1_000_000) {
    return `${sign}${formatNumber(abs / 1_000_000, { maximumFractionDigits: 1 })} B`
  }
  return `${sign}${formatNumber(abs, { maximumFractionDigits: 0 })} M`
}

export const PRESUPUESTO_MILLONES_NOTE =
  'M = millones de pesos. B = billones (millones de millones).'

/** True when `fecha` (ISO date) is more than {@link STALE_DATA_DAYS} before `now`. */
export function isDataStale(
  fecha: string | null | undefined,
  now = new Date(),
  maxAgeDays = STALE_DATA_DAYS,
): boolean {
  if (!fecha) return false
  try {
    const d = parseISO(fecha)
    if (!isValid(d)) return false
    return differenceInCalendarDays(now, d) > maxAgeDays
  } catch {
    return false
  }
}

export function formatPercent(value: number, asRatio = true): string {
  if (!Number.isFinite(value)) return '—'
  const normalized = asRatio ? value : value / 100
  return percentFormatter.format(normalized)
}

export function formatCurrency(value: number, currency = 'ARS'): string {
  if (!Number.isFinite(value)) return '—'
  if (currency === 'ARS') return currencyFormatter.format(value)
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatChange(
  value: number,
  { asPercent = false, asRatio = true }: { asPercent?: boolean; asRatio?: boolean } = {},
): string {
  if (!Number.isFinite(value)) return '—'
  if (asPercent) return formatPercent(value, asRatio)
  const sign = value > 0 ? '+' : ''
  return `${sign}${numberFormatter.format(value)}`
}

export function formatDate(
  value: string | Date,
  pattern = 'dd/MM/yyyy',
): string {
  try {
    const date = typeof value === 'string' ? parseISO(value) : value
    return formatDateFns(date, pattern, { locale: es })
  } catch {
    return '—'
  }
}

export function formatDateTime(value: string | Date): string {
  return formatDate(value, "dd/MM/yyyy HH:mm")
}

/** Escape text for ECharts HTML tooltips (data comes from external APIs). */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
}

/** Probability (0–1) as an es-AR percentage with one decimal: "56,5 %". */
export function formatProbability(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return `${formatNumber(value * 100, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
}

/** Change in percentage points: "+2,1 pp", "-0,5 pp", "0,0 pp". */
export function formatPp(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const rounded = Math.round(value * 10) / 10
  const sign = rounded > 0 ? '+' : ''
  return `${sign}${formatNumber(rounded, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} pp`
}
