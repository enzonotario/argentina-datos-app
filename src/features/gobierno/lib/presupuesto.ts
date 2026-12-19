import {
  formatDate,
  formatNumber,
  formatPresupuestoMillones,
  PRESUPUESTO_MILLONES_NOTE,
} from '@/lib/format'
import type {
  MedidaGastoNacional,
  PresupuestoEjecucion,
  PresupuestoEjecucionPunto,
  PresupuestoFinalidad,
  PresupuestoFinalidadAnio,
  PresupuestoProvinciaSerie,
  PresupuestoProvinciaSeriePunto,
  PresupuestoProvinciaYearRow,
  PresupuestoProvinciasYear,
  UnidadFinalidad,
  UnidadPresupuesto,
} from '@/types/presupuesto'

export const FINALIDAD_SOCIAL_ID = 3
export const FUNCION_SEGURIDAD_SOCIAL_ID = 3

const SHORT_NAMES: Record<string, string> = {
  '02': 'CABA',
  '06': 'BA',
  '10': 'Catamarca',
  '14': 'Córdoba',
  '18': 'Corrientes',
  '22': 'Chaco',
  '26': 'Chubut',
  '30': 'Entre Ríos',
  '34': 'Formosa',
  '38': 'Jujuy',
  '42': 'La Pampa',
  '46': 'La Rioja',
  '50': 'Mendoza',
  '54': 'Misiones',
  '58': 'Neuquén',
  '62': 'Río Negro',
  '66': 'Salta',
  '70': 'San Juan',
  '74': 'San Luis',
  '78': 'Santa Cruz',
  '82': 'Santa Fe',
  '86': 'Sgo. Estero',
  '90': 'Tucumán',
  '94': 'T. del Fuego',
}

export function provinceShortName(id: string, nombre?: string): string {
  return SHORT_NAMES[id] ?? nombre ?? id
}

/** Convert a nominal amount to constant pesos of the reference year via CER averages. */
export function toConstantPesos(
  value: number | null | undefined,
  cerYear: number | null | undefined,
  cerRef: number | null | undefined,
): number | null {
  if (
    value == null ||
    cerYear == null ||
    cerRef == null ||
    !Number.isFinite(value) ||
    !Number.isFinite(cerYear) ||
    !Number.isFinite(cerRef) ||
    cerYear === 0
  ) {
    return null
  }
  return value * (cerRef / cerYear)
}

/** Per-capita pesos. Amounts are in millions of pesos; the result is plain pesos. */
export function toPerCapitaPesos(
  valueMillions: number | null | undefined,
  poblacion: number | null | undefined,
): number | null {
  if (
    valueMillions == null ||
    poblacion == null ||
    !Number.isFinite(valueMillions) ||
    !Number.isFinite(poblacion) ||
    poblacion <= 0
  ) {
    return null
  }
  return (valueMillions * 1_000_000) / poblacion
}

/** Execution rate as a percentage of the current appropriation. */
export function ejecucionPct(
  devengado: number | null | undefined,
  vigente: number | null | undefined,
): number | null {
  if (
    devengado == null ||
    vigente == null ||
    !Number.isFinite(devengado) ||
    !Number.isFinite(vigente) ||
    vigente === 0
  ) {
    return null
  }
  return (devengado / vigente) * 100
}

export function realChangeRatio(
  current: number,
  previous: number,
  cerCurrent: number,
  cerPrevious: number,
): number | null {
  const currentReal = toConstantPesos(current, cerCurrent, cerCurrent)
  const previousReal = toConstantPesos(previous, cerPrevious, cerCurrent)
  if (
    currentReal == null ||
    previousReal == null ||
    previousReal === 0 ||
    !Number.isFinite(currentReal)
  ) {
    return null
  }
  return currentReal / previousReal - 1
}

export function latestClosedEjecucion(
  data: PresupuestoEjecucion | undefined,
): PresupuestoEjecucionPunto | null {
  if (!data) return null
  const closed = data.serie.filter((row) => !row.parcial)
  return closed[closed.length - 1] ?? data.serie[data.serie.length - 1] ?? null
}

export function previousClosedEjecucion(
  data: PresupuestoEjecucion | undefined,
  closed: PresupuestoEjecucionPunto | null,
): PresupuestoEjecucionPunto | null {
  if (!data || !closed) return null
  const earlier = data.serie.filter((row) => !row.parcial && row.anio < closed.anio)
  return earlier[earlier.length - 1] ?? null
}

export function partialEjecucion(
  data: PresupuestoEjecucion | undefined,
): PresupuestoEjecucionPunto | null {
  if (!data) return null
  return [...data.serie].reverse().find((row) => row.parcial) ?? null
}

export function finalidadYear(
  data: PresupuestoFinalidad | undefined,
  anio: number | null,
): PresupuestoFinalidadAnio | null {
  if (!data || anio == null) return null
  return data.serie.find((row) => row.anio === anio) ?? null
}

export function finalidadTotal(year: PresupuestoFinalidadAnio | null): number | null {
  if (!year) return null
  const total = year.finalidades.reduce((sum, item) => sum + item.devengado, 0)
  return Number.isFinite(total) && total !== 0 ? total : null
}

export function shareOfTotal(part: number, total: number | null): number | null {
  if (total == null || total === 0 || !Number.isFinite(part)) return null
  return (part / total) * 100
}

export function socialShares(year: PresupuestoFinalidadAnio | null): {
  serviciosSociales: number | null
  seguridadSocial: number | null
} {
  const total = finalidadTotal(year)
  const social = year?.finalidades.find((item) => item.id === FINALIDAD_SOCIAL_ID)
  const seguridad = social?.funciones.find(
    (item) => item.id === FUNCION_SEGURIDAD_SOCIAL_ID,
  )
  return {
    serviciosSociales: social ? shareOfTotal(social.devengado, total) : null,
    seguridadSocial: seguridad ? shareOfTotal(seguridad.devengado, total) : null,
  }
}

export function yearDate(anio: number): string {
  return `${anio}-01-01`
}

export function latestClosedYearFromList(
  years: Array<{ anio: number; parcial: boolean }>,
): number | null {
  const closed = years.filter((year) => !year.parcial).map((year) => year.anio)
  if (closed.length > 0) return Math.max(...closed)
  if (years.length === 0) return null
  return Math.max(...years.map((year) => year.anio))
}

export function yearHasPopulation(year: PresupuestoProvinciasYear | undefined): boolean {
  if (!year) return false
  return year.provincias.some(
    (row) => row.poblacion != null && Number.isFinite(row.poblacion) && row.poblacion > 0,
  )
}

export function isPercentMedida(medida: MedidaGastoNacional): boolean {
  return medida === 'ejecucionPct'
}

export function medidaLabel(medida: MedidaGastoNacional): string {
  switch (medida) {
    case 'devengado':
      return 'Devengado'
    case 'vigente':
      return 'Vigente'
    case 'presupuestado':
      return 'Presupuestado'
    case 'ejecucionPct':
      return '% de ejecución'
  }
}

export function unidadLabel(unidad: UnidadPresupuesto, refYear: number | null): string {
  if (unidad === 'constante') {
    return refYear != null ? `Pesos constantes de ${refYear}` : 'Pesos constantes'
  }
  if (unidad === 'perCapita') return 'Pesos por habitante'
  return 'Pesos nominales'
}

export function finalidadUnidadLabel(
  unidad: UnidadFinalidad,
  refYear: number | null,
): string {
  if (unidad === 'share') return '% del total'
  if (unidad === 'pib') return '% del PIB'
  return refYear != null ? `Pesos constantes de ${refYear}` : 'Pesos constantes'
}

type AmountRow = {
  presupuestado: number
  vigente: number
  devengado: number
  pagado?: number
  poblacion?: number | null
}

export function gastoAmount(row: AmountRow, medida: MedidaGastoNacional): number | null {
  if (medida === 'ejecucionPct') return ejecucionPct(row.devengado, row.vigente)
  return row[medida]
}

export function convertGastoValue(
  row: AmountRow,
  medida: MedidaGastoNacional,
  unidad: UnidadPresupuesto,
  cerYear: number | null | undefined,
  cerRef: number | null | undefined,
): number | null {
  const amount = gastoAmount(row, medida)
  if (amount == null) return null
  if (medida === 'ejecucionPct') return amount
  if (unidad === 'perCapita') return toPerCapitaPesos(amount, row.poblacion)
  if (unidad === 'constante') return toConstantPesos(amount, cerYear, cerRef)
  return amount
}

export function valuesByProvinceId(
  year: PresupuestoProvinciasYear | undefined,
  medida: MedidaGastoNacional,
  unidad: UnidadPresupuesto,
  cerRef: number | null,
): Record<string, number | null> {
  const values: Record<string, number | null> = {}
  if (!year) return values
  for (const row of year.provincias) {
    values[row.id] = convertGastoValue(row, medida, unidad, year.cerPromedioAnio, cerRef)
  }
  return values
}

export function findProvincia(
  year: PresupuestoProvinciasYear | undefined,
  id: string,
): PresupuestoProvinciaYearRow | undefined {
  return year?.provincias.find((row) => row.id === id)
}

export function serieMeasurePoints(
  serie: PresupuestoProvinciaSerie | undefined,
  medida: MedidaGastoNacional,
  unidad: UnidadPresupuesto,
  cerRef: number | null,
): { date: string; value: number }[] {
  if (!serie) return []
  const points: { date: string; value: number }[] = []
  for (const row of serie.serie) {
    const value = convertGastoValue(row, medida, unidad, row.cerPromedioAnio, cerRef)
    if (value == null) continue
    points.push({ date: yearDate(row.anio), value })
  }
  return points
}

export { formatPresupuestoMillones, PRESUPUESTO_MILLONES_NOTE }

export function formatPresupuestoValue(
  value: number | null | undefined,
  medida: MedidaGastoNacional,
  unidad: UnidadPresupuesto,
): string {
  if (value == null || !Number.isFinite(value)) return '—'
  if (medida === 'ejecucionPct') {
    return `${formatNumber(value, { maximumFractionDigits: 1 })} %`
  }
  if (unidad === 'perCapita') {
    return `${formatNumber(value, { maximumFractionDigits: 0 })} $`
  }
  return formatPresupuestoMillones(value)
}

/** Nice Y-axis ceiling for stacked "% del PIB" (data max is ~26 %). */
export function stackedPercentAxisMax(maxValue: number): number {
  if (!Number.isFinite(maxValue) || maxValue <= 0) return 10
  return Math.max(10, Math.ceil(maxValue / 5) * 5)
}

export function formatShare(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${formatNumber(value, { maximumFractionDigits: 1 })} %`
}

export function corteNote(
  parcial: boolean | undefined,
  corte: string | undefined,
): string | null {
  if (!parcial) return null
  if (corte) return `Año parcial · corte ${formatDate(corte)}`
  return 'Año parcial'
}

export function cerByYearFromEjecucion(
  data: PresupuestoEjecucion | undefined,
): Map<number, number> {
  const map = new Map<number, number>()
  for (const row of data?.serie ?? []) {
    if (Number.isFinite(row.cerPromedioAnio)) map.set(row.anio, row.cerPromedioAnio)
  }
  return map
}

export function pibByYear(data: PresupuestoEjecucion | undefined): Map<number, number> {
  const map = new Map<number, number>()
  for (const row of data?.serie ?? []) {
    if (row.pib != null && Number.isFinite(row.pib) && row.pib !== 0) {
      map.set(row.anio, row.pib)
    }
  }
  return map
}

export function finalidadChartValue(
  amount: number,
  unidad: UnidadFinalidad,
  total: number,
  pib: number | undefined,
  cerYear: number,
  cerRef: number | null,
): number | null {
  if (unidad === 'share') return shareOfTotal(amount, total)
  if (unidad === 'pib') {
    if (pib == null || pib === 0) return null
    return (amount / pib) * 100
  }
  return toConstantPesos(amount, cerYear, cerRef)
}

export function seriePointForYear(
  serie: PresupuestoProvinciaSerie | undefined,
  anio: number,
): PresupuestoProvinciaSeriePunto | undefined {
  return serie?.serie.find((point) => point.anio === anio)
}
