import { formatNumber } from '@/lib/format'
import type {
  CategoriaFiscal,
  EjecucionProvinciaYear,
  EjecucionSerie,
  EjecucionSeriePoint,
  EjecucionYear,
  FiscalAmountField,
  MedidaFiscal,
  UnidadCuenta,
} from '@/types/ejecucion-provincial'

export const CATEGORIA_OPTIONS: { id: CategoriaFiscal; label: string }[] = [
  { id: 'resultado', label: 'Resultado fiscal' },
  { id: 'ingresos', label: 'Ingresos' },
  { id: 'gastos', label: 'Gastos' },
]

export const MEDIDAS_POR_CATEGORIA: Record<
  CategoriaFiscal,
  { id: MedidaFiscal; label: string }[]
> = {
  resultado: [
    { id: 'resultadoFinanciero', label: 'Financiero' },
    { id: 'resultadoPrimario', label: 'Primario' },
    { id: 'resultadoEconomico', label: 'Económico' },
    { id: 'resultadoFinancieroPct', label: 'Financiero % de ingresos totales' },
    { id: 'resultadoPrimarioPct', label: 'Primario % de ingresos totales' },
    { id: 'resultadoEconomicoPct', label: 'Económico % de ingresos totales' },
  ],
  ingresos: [
    { id: 'ingresosTotales', label: 'Totales' },
    { id: 'ingresosCorrientes', label: 'Corrientes' },
    { id: 'ingresosTributariosPropios', label: 'Tributarios propios' },
    { id: 'transferenciasCorrientes', label: 'Transferencias' },
  ],
  gastos: [
    { id: 'gastosTotales', label: 'Totales' },
    { id: 'gastosCorrientes', label: 'Corrientes' },
    { id: 'gastoPersonal', label: 'Personal' },
    { id: 'gastoCapital', label: 'Capital' },
  ],
}

const RESULTADO_PCT: Record<
  'resultadoFinancieroPct' | 'resultadoPrimarioPct' | 'resultadoEconomicoPct',
  FiscalAmountField
> = {
  resultadoFinancieroPct: 'resultadoFinanciero',
  resultadoPrimarioPct: 'resultadoPrimario',
  resultadoEconomicoPct: 'resultadoEconomico',
}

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

export function isPercentMeasure(medida: MedidaFiscal): boolean {
  return medida.endsWith('Pct')
}

export function isResultMeasure(medida: MedidaFiscal): boolean {
  return medida.startsWith('resultado')
}

export function defaultMedida(categoria: CategoriaFiscal): MedidaFiscal {
  return MEDIDAS_POR_CATEGORIA[categoria][0]!.id
}

export function categoriaOf(medida: MedidaFiscal): CategoriaFiscal {
  if (medida.startsWith('resultado')) return 'resultado'
  if (medida.startsWith('ingresos') || medida === 'transferenciasCorrientes') {
    return 'ingresos'
  }
  return 'gastos'
}

export function medidaLabel(medida: MedidaFiscal): string {
  for (const options of Object.values(MEDIDAS_POR_CATEGORIA)) {
    const found = options.find((item) => item.id === medida)
    if (found) return found.label
  }
  return medida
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

/**
 * Per-capita pesos. Fiscal amounts are in millions of pesos; the result is
 * plain pesos per inhabitant.
 */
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

function amountOf(
  row: EjecucionProvinciaYear | EjecucionSeriePoint,
  field: FiscalAmountField,
): number | null {
  const value = row[field]
  return value == null || !Number.isFinite(value) ? null : value
}

function percentOfIngresos(
  row: EjecucionProvinciaYear | EjecucionSeriePoint,
  field: FiscalAmountField,
): number | null {
  const result = amountOf(row, field)
  const ingresos = amountOf(row, 'ingresosTotales')
  if (result == null || ingresos == null || ingresos === 0) return null
  return (result / ingresos) * 100
}

export function measureValue(
  row: EjecucionProvinciaYear | EjecucionSeriePoint,
  medida: MedidaFiscal,
  unidad: UnidadCuenta,
  opts: {
    cerYear?: number | null
    cerRef?: number | null
  } = {},
): number | null {
  if (medida in RESULTADO_PCT) {
    return percentOfIngresos(
      row,
      RESULTADO_PCT[medida as keyof typeof RESULTADO_PCT],
    )
  }
  const amount = amountOf(row, medida as FiscalAmountField)
  if (unidad === 'perCapita') {
    return toPerCapitaPesos(amount, row.poblacion)
  }
  if (unidad === 'constante') {
    return toConstantPesos(amount, opts.cerYear, opts.cerRef)
  }
  return amount
}

export function yearHasPopulation(year: EjecucionYear | undefined): boolean {
  if (!year) return false
  return year.provincias.some(
    (row) => row.poblacion != null && Number.isFinite(row.poblacion) && row.poblacion > 0,
  )
}

export function latestClosedYear(
  years: EjecucionYear[],
): number | null {
  const closed = years
    .filter((year) => year.trimestre === 4)
    .map((year) => year.anio)
    .sort((a, b) => a - b)
  if (closed.length > 0) return closed[closed.length - 1]!
  if (years.length === 0) return null
  return Math.max(...years.map((year) => year.anio))
}

export function cerByYear(years: EjecucionYear[]): Map<number, number> {
  const map = new Map<number, number>()
  for (const year of years) {
    if (Number.isFinite(year.cerPromedioAnio)) {
      map.set(year.anio, year.cerPromedioAnio)
    }
  }
  return map
}

export function valuesByProvinceId(
  year: EjecucionYear | undefined,
  medida: MedidaFiscal,
  unidad: UnidadCuenta,
  cerRef: number | null,
): Record<string, number | null> {
  const values: Record<string, number | null> = {}
  if (!year) return values
  for (const row of year.provincias) {
    values[row.id] = measureValue(row, medida, unidad, {
      cerYear: year.cerPromedioAnio,
      cerRef,
    })
  }
  return values
}

export function findProvincia(
  year: EjecucionYear | undefined,
  id: string,
): EjecucionProvinciaYear | undefined {
  return year?.provincias.find((row) => row.id === id)
}

export function seriePointForYear(
  serie: EjecucionSerie | undefined,
  anio: number,
): EjecucionSeriePoint | undefined {
  return serie?.serie.find((point) => point.anio === anio)
}

export function serieMeasurePoints(
  serie: EjecucionSerie | undefined,
  medida: MedidaFiscal,
  unidad: UnidadCuenta,
  cerMap: Map<number, number>,
  cerRef: number | null,
): { date: string; value: number }[] {
  if (!serie) return []
  const points: { date: string; value: number }[] = []
  for (const row of serie.serie) {
    const value = measureValue(row, medida, unidad, {
      cerYear: cerMap.get(row.anio) ?? null,
      cerRef,
    })
    if (value == null || !Number.isFinite(value)) continue
    points.push({ date: `${row.anio}-01-01`, value })
  }
  return points
}

export function formatMillones(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const abs = Math.abs(value)
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : 2
  const sign = value < 0 ? '-' : ''
  return `${sign}$ ${formatNumber(abs, { maximumFractionDigits: digits })} M`
}

export function formatPerCapita(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const sign = value < 0 ? '-' : ''
  return `${sign}$ ${formatNumber(Math.abs(value), { maximumFractionDigits: 0 })}`
}

export function formatPercentPoints(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return `${formatNumber(value, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} %`
}

export function formatFiscalValue(
  value: number | null | undefined,
  medida: MedidaFiscal,
  unidad: UnidadCuenta,
): string {
  if (value == null || !Number.isFinite(value)) return '—'
  if (isPercentMeasure(medida)) return formatPercentPoints(value)
  if (unidad === 'perCapita') return formatPerCapita(value)
  return formatMillones(value)
}

export function unidadLabel(
  unidad: UnidadCuenta,
  refYear: number | null,
): string {
  if (unidad === 'constante') {
    return refYear != null
      ? `Pesos constantes (de ${refYear})`
      : 'Pesos constantes'
  }
  if (unidad === 'perCapita') return 'Pesos por habitante'
  return 'Pesos nominales'
}

export function trimestreNote(trimestre: number | undefined): string | null {
  if (trimestre == null || trimestre >= 4) return null
  return `acumulado al ${trimestre} trimestre`
}
