import type { Presidente } from '@/types/gobierno'

export interface MandatoPeriodo {
  nombre: string
  inicio: string
  fin: string
  partido: string
  etiqueta: string
  inicioSerie: string
  finSerie: string
  /**
   * First category of the following term (half-open end). Omitted on the last
   * visible band, which ends inclusively at `finSerie`.
   */
  finExclusiveSerie?: string
  /** Portrait URL from `/v1/presidentes` (`imagen`). */
  imagen?: string
}

interface TerminoFuente {
  nombre: string
  inicio: string
  fin: string
  partido: string
  imagen?: string
}

function normalizeName(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function isoDate(fecha: string): string {
  return fecha.slice(0, 10)
}

const ETIQUETAS: Array<{ test: (n: string, inicio: string) => boolean; etiqueta: string }> = [
  { test: (n) => n.includes('rua'), etiqueta: 'De la Rúa' },
  { test: (n) => n.includes('duhalde'), etiqueta: 'Duhalde' },
  { test: (n) => n.includes('nestor') && n.includes('kirchner'), etiqueta: 'Kirchner' },
  {
    test: (n, inicio) => n.includes('cristina') && inicio.startsWith('2007'),
    etiqueta: 'Cristina F. I',
  },
  { test: (n) => n.includes('cristina'), etiqueta: 'Cristina F. II' },
  { test: (n) => n.includes('macri'), etiqueta: 'Macri' },
  { test: (n) => n.includes('alberto') && n.includes('fernandez'), etiqueta: 'Alberto F.' },
  { test: (n) => n.includes('milei'), etiqueta: 'Milei' },
  { test: (n) => n.includes('juan domingo') && n.includes('peron'), etiqueta: 'Perón' },
  { test: (n) => n.includes('martinez de peron') || n.includes('estela'), etiqueta: 'Isabel' },
  { test: (n) => n.includes('alfonsin'), etiqueta: 'Alfonsín' },
  { test: (n) => n.includes('menem'), etiqueta: 'Menem' },
  { test: (n) => n.includes('frondizi'), etiqueta: 'Frondizi' },
  { test: (n) => n.includes('illia'), etiqueta: 'Illia' },
  { test: (n) => n.includes('campora'), etiqueta: 'Cámpora' },
  { test: (n) => n.includes('lastiri'), etiqueta: 'Lastiri' },
  { test: (n) => n.includes('bignone'), etiqueta: 'Bignone' },
]

const SURNAME_PARTICLES = new Set(['de', 'del', 'la', 'las', 'los', 'y'])

/** Short chart label: surname, with a few stable exceptions. */
export function etiquetaMandato(nombre: string, inicio: string): string {
  const n = normalizeName(nombre)
  const mapped = ETIQUETAS.find((item) => item.test(n, inicio))?.etiqueta
  if (mapped) return mapped
  const parts = nombre.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return nombre
  let i = parts.length - 1
  while (i > 0 && SURNAME_PARTICLES.has(normalizeName(parts[i - 1] ?? ''))) i -= 1
  return parts.slice(i).join(' ') || parts[parts.length - 1]!
}

function uniqueSortedTerms(
  presidentes: readonly Presidente[],
  ultima: string,
): TerminoFuente[] {
  const seen = new Set<string>()
  const raw: TerminoFuente[] = []
  for (const presidente of presidentes) {
    if (!presidente.inicio) continue
    const key = `${presidente.nombre}|${presidente.inicio}`
    if (seen.has(key)) continue
    seen.add(key)
    raw.push({
      nombre: presidente.nombre,
      inicio: isoDate(presidente.inicio),
      fin: isoDate(presidente.fin || ultima),
      partido: presidente.partido,
      imagen: presidente.imagen,
    })
  }
  raw.sort((a, b) => a.inicio.localeCompare(b.inicio) || a.fin.localeCompare(b.fin))
  return raw
}

function exclusiveEnd(terms: readonly TerminoFuente[], index: number): string | null {
  return terms[index + 1]?.inicio ?? null
}

function termIndexForFecha(fecha: string, terms: readonly TerminoFuente[]): number {
  const day = isoDate(fecha)
  let found = -1
  for (let i = 0; i < terms.length; i++) {
    const term = terms[i]!
    if (day < term.inicio) break
    const until = exclusiveEnd(terms, i)
    if (until == null || day < until) found = i
  }
  return found
}

function projectTermsOntoFechas(
  terms: readonly TerminoFuente[],
  fechas: readonly string[],
): MandatoPeriodo[] {
  if (!fechas.length || !terms.length) return []
  const owner = fechas.map((fecha) => termIndexForFecha(fecha, terms))

  const bands: MandatoPeriodo[] = []
  let i = 0
  while (i < fechas.length) {
    const termIdx = owner[i]!
    if (termIdx < 0) {
      i += 1
      continue
    }
    let j = i
    while (j + 1 < fechas.length && owner[j + 1] === termIdx) j += 1
    const term = terms[termIdx]!
    bands.push({
      nombre: term.nombre,
      inicio: term.inicio,
      fin: term.fin,
      partido: term.partido,
      imagen: term.imagen,
      etiqueta: etiquetaMandato(term.nombre, term.inicio),
      inicioSerie: fechas[i]!,
      finSerie: fechas[j]!,
      finExclusiveSerie: fechas[j + 1],
    })
    i = j + 1
  }
  return bands
}

/**
 * Project presidential terms onto a category axis.
 * Each series date belongs to the term covering that observation day
 * (`inicio <= fecha < next.inicio`). Adjacent bands never share a category.
 */
export function mandatosEnSerie(
  presidentes: readonly Presidente[],
  fechas: readonly string[],
): MandatoPeriodo[] {
  if (!fechas.length) return []
  const terms = uniqueSortedTerms(presidentes, fechas[fechas.length - 1]!)
  return projectTermsOntoFechas(terms, fechas)
}

/** Re-clip already computed terms onto the currently visible categories. */
export function clipMandatosToFechas(
  mandatos: readonly MandatoPeriodo[],
  fechas: readonly string[],
): MandatoPeriodo[] {
  if (!fechas.length || !mandatos.length) return []
  return mandatosEnSerie(
    mandatos.map((periodo) => ({
      nombre: periodo.nombre,
      inicio: periodo.inicio,
      fin: periodo.fin,
      partido: periodo.partido,
      vicepresidente: '',
      imagen: periodo.imagen,
    })),
    fechas,
  )
}

/** Category index range `[start, end)` for a projected term on `fechas`. */
export function bandCategorySpan(
  fechas: readonly string[],
  periodo: Pick<MandatoPeriodo, 'inicioSerie' | 'finSerie' | 'finExclusiveSerie'>,
): { start: number; endExclusive: number } | null {
  const start = fechas.indexOf(periodo.inicioSerie)
  if (start < 0) return null
  if (periodo.finExclusiveSerie) {
    const endExclusive = fechas.indexOf(periodo.finExclusiveSerie)
    if (endExclusive < 0 || endExclusive <= start) return null
    return { start, endExclusive }
  }
  const end = fechas.indexOf(periodo.finSerie)
  if (end < 0 || end < start) return null
  return { start, endExclusive: end + 1 }
}
