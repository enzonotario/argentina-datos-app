import { etiquetaMandato } from '../../gobierno/lib/mandatos.ts'
import type { Presidente } from '@/types/gobierno'
import type { InflacionPunto } from '@/types/economia'

/** First democratic inauguration used as the "since 1983" cutoff. */
export const INFLACION_PRESIDENTES_DESDE_1983 = '1983-12-10'

export interface InflacionPresidenteTerm {
  nombre: string
  inicio: string
  fin: string | null
  partido: string
  imagen?: string
}

export interface InflacionPresidentePoint {
  date: string
  /** Cumulative inflation in percent since the term start (0 at the start point). */
  acumulada: number
  /** Assigned CPI months elapsed at this point (0 at the start point). */
  monthsInOffice: number
}

export interface InflacionPresidenteSerie {
  id: string
  nombre: string
  etiqueta: string
  inicio: string
  fin: string | null
  imagen?: string
  points: InflacionPresidentePoint[]
}

function isoDate(fecha: string): string {
  return fecha.slice(0, 10)
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function yearMonth(fecha: string): string {
  return fecha.slice(0, 7)
}

/** Last calendar day of `YYYY-MM`, as `YYYY-MM-DD`. */
export function monthEndIso(ym: string): string {
  const year = Number(ym.slice(0, 4))
  const month = Number(ym.slice(5, 7))
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return `${year}-${pad2(month)}-${pad2(last)}`
}

/** Month-end date of the calendar month before `fecha`. */
export function previousMonthEnd(fecha: string): string {
  const year = Number(fecha.slice(0, 4))
  const month = Number(fecha.slice(5, 7))
  const prevYear = month === 1 ? year - 1 : year
  const prevMonth = month === 1 ? 12 : month - 1
  return monthEndIso(`${prevYear}-${pad2(prevMonth)}`)
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function uniqueSortedTerms(
  presidentes: readonly Presidente[],
): InflacionPresidenteTerm[] {
  const seen = new Set<string>()
  const raw: InflacionPresidenteTerm[] = []
  for (const presidente of presidentes) {
    if (!presidente.inicio) continue
    const key = `${presidente.nombre}|${presidente.inicio}`
    if (seen.has(key)) continue
    seen.add(key)
    raw.push({
      nombre: presidente.nombre,
      inicio: isoDate(presidente.inicio),
      fin: presidente.fin ? isoDate(presidente.fin) : null,
      partido: presidente.partido,
      imagen: presidente.imagen,
    })
  }
  raw.sort(
    (a, b) =>
      a.inicio.localeCompare(b.inicio) || (a.fin ?? '').localeCompare(b.fin ?? ''),
  )
  return raw
}

/**
 * Half-open exclusive end for a term: next term's inauguration, otherwise the
 * day after `fin`, or open-ended for a sitting president.
 * The handover day belongs to the incoming president.
 */
function exclusiveEnd(
  terms: readonly InflacionPresidenteTerm[],
  index: number,
): string | null {
  const next = terms[index + 1]
  if (next) return next.inicio
  const fin = terms[index]?.fin
  if (!fin) return null
  const [y, m, d] = fin.split('-').map(Number)
  const nextDay = new Date(Date.UTC(y!, m! - 1, d! + 1))
  return `${nextDay.getUTCFullYear()}-${pad2(nextDay.getUTCMonth() + 1)}-${pad2(nextDay.getUTCDate())}`
}

function termCoversDay(
  terms: readonly InflacionPresidenteTerm[],
  index: number,
  day: string,
): boolean {
  const term = terms[index]!
  if (day < term.inicio) return false
  const until = exclusiveEnd(terms, index)
  return until == null || day < until
}

/**
 * Assign a calendar month to the president who held office for the most days
 * of that month. A 10 December inauguration therefore gives December to the
 * incoming president (22 vs 9 days). Ties go to the later-starting term.
 */
export function presidentForMonthMajority(
  ym: string,
  presidentes: readonly Presidente[],
): InflacionPresidenteTerm | null {
  const terms = uniqueSortedTerms(presidentes)
  return presidentForMonthMajorityFromTerms(ym, terms)
}

function presidentForMonthMajorityFromTerms(
  ym: string,
  terms: readonly InflacionPresidenteTerm[],
): InflacionPresidenteTerm | null {
  if (!/^\d{4}-\d{2}$/.test(ym) || terms.length === 0) return null
  const year = Number(ym.slice(0, 4))
  const month = Number(ym.slice(5, 7))
  const dim = daysInMonth(year, month)
  const counts = Array.from({ length: terms.length }, () => 0)

  for (let day = 1; day <= dim; day++) {
    const iso = `${year}-${pad2(month)}-${pad2(day)}`
    for (let i = 0; i < terms.length; i++) {
      if (termCoversDay(terms, i, iso)) {
        counts[i] = (counts[i] ?? 0) + 1
        break
      }
    }
  }

  let best = -1
  let bestCount = 0
  for (let i = 0; i < terms.length; i++) {
    const count = counts[i] ?? 0
    if (count > bestCount || (count === bestCount && count > 0 && i > best)) {
      best = i
      bestCount = count
    }
  }
  return best >= 0 && bestCount > 0 ? terms[best]! : null
}

function uniqueTermLabels(
  terms: readonly InflacionPresidenteTerm[],
): Map<string, string> {
  const groups = new Map<string, InflacionPresidenteTerm[]>()
  for (const term of terms) {
    const base = etiquetaMandato(term.nombre, term.inicio)
    const list = groups.get(base) ?? []
    list.push(term)
    groups.set(base, list)
  }
  const labels = new Map<string, string>()
  const romans = ['I', 'II', 'III', 'IV', 'V', 'VI']
  for (const [base, list] of groups) {
    if (list.length === 1) {
      labels.set(`${list[0]!.nombre}|${list[0]!.inicio}`, base)
      continue
    }
    list.forEach((term, index) => {
      labels.set(
        `${term.nombre}|${term.inicio}`,
        `${base} ${romans[index] ?? String(index + 1)}`,
      )
    })
  }
  return labels
}

function termKey(term: InflacionPresidenteTerm): string {
  return `${term.nombre}|${term.inicio}`
}

/**
 * Build one cumulative-inflation series per presidential term.
 *
 * Each month of the CPI series is assigned with `presidentForMonthMajority`.
 * The first point of a line is 0% at the month-end before the first assigned
 * CPI month. Cumulative inflation is `prod(1 + m/100) - 1`, in percent.
 */
export function buildInflacionPresidenteSeries(
  inflacion: readonly InflacionPunto[],
  presidentes: readonly Presidente[],
): InflacionPresidenteSerie[] {
  const terms = uniqueSortedTerms(presidentes)
  if (!terms.length || !inflacion.length) return []

  const labels = uniqueTermLabels(terms)
  const monthly = [...inflacion].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const assigned = new Map<string, InflacionPunto[]>()

  for (const point of monthly) {
    const owner = presidentForMonthMajorityFromTerms(yearMonth(point.fecha), terms)
    if (!owner) continue
    const key = termKey(owner)
    const list = assigned.get(key) ?? []
    list.push(point)
    assigned.set(key, list)
  }

  const series: InflacionPresidenteSerie[] = []
  for (const term of terms) {
    const months = assigned.get(termKey(term))
    if (!months?.length) continue
    const first = months[0]!
    const points: InflacionPresidentePoint[] = [
      {
        date: previousMonthEnd(first.fecha),
        acumulada: 0,
        monthsInOffice: 0,
      },
    ]
    let factor = 1
    months.forEach((point, index) => {
      factor *= 1 + point.valor / 100
      points.push({
        date: point.fecha,
        acumulada: (factor - 1) * 100,
        monthsInOffice: index + 1,
      })
    })
    series.push({
      id: termKey(term),
      nombre: term.nombre,
      etiqueta: labels.get(termKey(term)) ?? etiquetaMandato(term.nombre, term.inicio),
      inicio: term.inicio,
      fin: term.fin,
      imagen: term.imagen,
      points,
    })
  }
  return series
}

export function lastNInflacionPresidenteSeries(
  series: readonly InflacionPresidenteSerie[],
  n: number,
): InflacionPresidenteSerie[] {
  if (n <= 0) return []
  return series.slice(Math.max(0, series.length - n))
}

export function inflacionPresidenteSeriesDesde1983(
  series: readonly InflacionPresidenteSerie[],
): InflacionPresidenteSerie[] {
  return series.filter((item) => item.inicio >= INFLACION_PRESIDENTES_DESDE_1983)
}

/** Price index `1 + x` so a 0% start can sit on a log axis. */
export function acumuladaToIndex(acumuladaPct: number): number {
  return 1 + acumuladaPct / 100
}

export function indexToAcumulada(index: number): number {
  return (index - 1) * 100
}
