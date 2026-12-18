import { computeBrecha } from '@/services/economia'
import { formatNumber } from '@/lib/format'
import type { DolarActual } from '@/types/economia'

/** Casas shown on the “vs oficial” dumbbell, in API id order. */
const SPREAD_CASAS = [
  'mayorista',
  'oficial',
  'bolsa',
  'blue',
  'cripto',
  'contadoconliqui',
  'tarjeta',
] as const

const SPREAD_LABELS: Record<(typeof SPREAD_CASAS)[number], string> = {
  mayorista: 'Mayorista',
  oficial: 'Oficial',
  bolsa: 'MEP',
  blue: 'Blue',
  cripto: 'Cripto',
  contadoconliqui: 'CCL',
  tarjeta: 'Tarjeta',
}

export interface DolarSpreadRow {
  casa: string
  label: string
  compra: number
  venta: number
  fechaActualizacion: string
  /** Percent difference of venta vs oficial. 0 on the oficial row. */
  brecha: number
  isOficial: boolean
}

/** Live DolarApi quotes as rows sorted by venta ascending. Empty if oficial is missing. */
export function toDolarSpreadRows(quotes: DolarActual[]): DolarSpreadRow[] {
  const byCasa = new Map(quotes.map((quote) => [quote.casa, quote]))
  const oficial = byCasa.get('oficial')
  if (!oficial || !Number.isFinite(oficial.venta) || oficial.venta === 0) return []

  const rows: DolarSpreadRow[] = []
  for (const casa of SPREAD_CASAS) {
    const quote = byCasa.get(casa)
    if (!quote || !Number.isFinite(quote.venta) || !Number.isFinite(quote.compra))
      continue
    const isOficial = casa === 'oficial'
    const brecha = isOficial ? 0 : computeBrecha(quote.venta, oficial.venta)
    if (brecha == null) continue
    rows.push({
      casa,
      label: SPREAD_LABELS[casa],
      compra: quote.compra,
      venta: quote.venta,
      fechaActualizacion: quote.fechaActualizacion,
      brecha,
      isOficial,
    })
  }

  rows.sort((a, b) => a.venta - b.venta || a.label.localeCompare(b.label, 'es'))
  return rows
}

/** "+3,33% · $1.705" — es-AR. Oficial is "0,00% · $…". */
export function formatSpreadLabel(brecha: number, venta: number): string {
  const sign = brecha > 0 ? '+' : ''
  const pct = formatNumber(brecha, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${sign}${pct}% · $${formatNumber(venta)}`
}
