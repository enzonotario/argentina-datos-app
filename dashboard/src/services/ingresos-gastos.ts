/**
 * IMIG fiscal flow — Sector Público Nacional (base caja), trailing 12 months.
 * Mapping documented in DASHBOARD_DATA_SOURCES.md (IMIG ingresos/gastos section).
 */
import { seriesGet, type SeriesPoint } from '@/services/api'
import { fetchDolarCasa } from '@/services/economia'
import type {
  FiscalFlowRow,
  FiscalFlowSnapshot,
  FiscalFlowTotals,
} from '@/types/gobierno'

/**
 * Nominal GDP at current prices (INDEC / SSPM), quarterly, millones de pesos.
 * Prefer `9.2_PPC_2004_T_22` (explicit “PIB a precios corrientes”); levels match
 * annual `9.1_PPC_2004_A_22` per quarter (annualized), so % PBI uses the mean of
 * the latest 4 quarters — not their sum.
 */
export const PIB_NOMINAL_SERIES_ID = '9.2_PPC_2004_T_22'

/** IMIG leaf series used by the flow view (monthly, millones de pesos). */
export const IMIG_SERIES = {
  // Ingresos
  aportes: '452.2_APORTES_COIAL_0_T_39_29',
  iva: '452.2_IVA_NETO_RROS_0_T_19_67',
  ganancias: '452.2_GANANCIASIAS_0_T_9_51',
  debCred: '452.2_DEBITOS_CRTOS_0_T_16_22',
  combustibles: '452.2_COMBUSTIBLLES_0_T_12_97',
  bienesPersonales: '452.2_BIENES_PERLES_0_T_17_26',
  impuestosInternos: '452.2_IMPUESTOS_NOS_0_T_18_87',
  restoTributarios: '452.2_RESTO_TRIBIOS_0_T_17_0',
  derechosExportacion: '452.2_DERECHOS_EION_0_T_20_42',
  derechosImportacion: '452.2_DERECHOS_IION_0_T_20_60',
  fgsRentas: '452.2_FGS_COBRADERO_0_T_53_90',
  restoRentas: '452.2_RESTO_RENTDAD_0_T_22_24',
  ingresosCapital: '452.2_INGRESOS_CTAL_0_T_16_75',
  restoIngresosCorrientes: '452.2_RESTO_INGRTES_0_T_25_96',
  ingresosNoTributarios: '452.2_INGRESOS_NIOS_0_T_23_2',
  transferenciasCorrientesIng: '452.2_TRANSFERENTES_0_T_25_22',
  // Gastos
  jubilaciones: '452.2_JUBILACIONVAS_0_T_36_18',
  salarios: '452.2_SALARIOSIOS_0_T_8_22',
  otrosFuncionamiento: '452.2_OTROS_GASTNTO_0_T_27_55',
  intereses: '452.3_INTERESES_TOS_0_M_15_62',
  energia: '452.2_ENERGIAGIA_0_T_7_56',
  transporte: '452.2_TRANSPORTERTE_0_T_10_32',
  otrasFunciones: '452.2_OTRAS_FUNCNES_0_T_15_25',
  asignaciones: '452.2_ASIGNACIONIJO_0_T_26_67',
  pami: '452.2_PRESTACIONSJP_0_T_19_86',
  otrosProgramas: '452.2_OTROS_PROGMAS_0_T_15_11',
  pensionesNc: '452.2_PENSIONES_VAS_0_T_26_164',
  universidades: '452.2_OTROS_CORRDES_0_T_45_79',
  restoCorrientes: '452.2_OTROS_CORRSTO_0_T_22_78',
  deficitEmpresas: '452.2_OTROS_CORRCAS_0_T_52_16',
  tpSeguridadSocial: '452.2_TRANSFERENIAL_0_T_53_66',
  tpOtras: '452.2_TRANSFERENRAS_0_T_42_55',
  tpEducacion: '452.2_TRANSFERENION_0_T_46_94',
  tpDesarrolloSocial: '452.2_TRANSFERENIAL_0_T_54_58',
  tpSalud: '452.2_TRANSFERENLUD_0_T_42_88',
  capitalTransporteNacion: '452.3_CAPITAL_TRION_0_M_25_82',
  capitalFondoFederal: '452.3_FONDO_FEDERIO_0_M_23_90',
  capitalEnergiaNacion: '452.2_CAPITAL_ENION_0_T_22_35',
  capitalEducacionNacion: '452.3_CAPITAL_EDION_0_M_24_92',
  capitalOtrosNacion: '452.3_CAPITAL_OTION_0_M_20_10',
  capitalViviendaNacion: '452.3_CAPITAL_VIION_0_M_23_52',
  capitalAguaNacion: '452.3_CAPITAL_AGION_0_M_41_40',
  capitalTransporteProv: '452.3_CAPITAL_TRIAS_0_M_43_35',
  capitalEnergiaProv: '452.3_CAPITAL_ENIAS_0_M_40_18',
  capitalViviendaProv: '452.3_CAPITAL_VIIAS_0_M_41_41',
  capitalOtrosProv: '452.3_CAPITAL_OTIAS_0_M_38_72',
  capitalEducacionProv: '452.3_CAPITAL_EDIAS_0_M_42_42',
  capitalAguaProv: '452.3_CAPITAL_AGIAS_0_M_59_12',
  // Totales / resultados
  resultadoFinanciero: '452.3_RESULTADO_ERO_0_M_20_25',
  resultadoPrimario: '452.3_RESULTADO_RIO_0_M_18_54',
} as const

export type ImigSeriesKey = keyof typeof IMIG_SERIES

/** Leaf series that sum to total ingresos (verified vs resultado financiero). */
export const IMIG_INGRESO_LEAF_KEYS: ImigSeriesKey[] = [
  'aportes',
  'iva',
  'ganancias',
  'debCred',
  'combustibles',
  'bienesPersonales',
  'impuestosInternos',
  'restoTributarios',
  'derechosExportacion',
  'derechosImportacion',
  'fgsRentas',
  'restoRentas',
  'ingresosCapital',
  'restoIngresosCorrientes',
  'ingresosNoTributarios',
  'transferenciasCorrientesIng',
]

/** Leaf series that sum to total gastos (primarios + intereses). */
export const IMIG_GASTO_LEAF_KEYS: ImigSeriesKey[] = [
  'jubilaciones',
  'salarios',
  'otrosFuncionamiento',
  'intereses',
  'energia',
  'transporte',
  'otrasFunciones',
  'asignaciones',
  'pami',
  'otrosProgramas',
  'pensionesNc',
  'universidades',
  'restoCorrientes',
  'deficitEmpresas',
  'tpSeguridadSocial',
  'tpOtras',
  'tpEducacion',
  'tpDesarrolloSocial',
  'tpSalud',
  'capitalTransporteNacion',
  'capitalFondoFederal',
  'capitalEnergiaNacion',
  'capitalEducacionNacion',
  'capitalOtrosNacion',
  'capitalViviendaNacion',
  'capitalAguaNacion',
  'capitalTransporteProv',
  'capitalEnergiaProv',
  'capitalViviendaProv',
  'capitalOtrosProv',
  'capitalEducacionProv',
  'capitalAguaProv',
]

export type FiscalRowKind = 'ingreso' | 'gasto'

export interface FiscalRowMapping {
  id: string
  label: string
  kind: FiscalRowKind
  /** Leaf keys summed for this display row. Empty when residual. */
  seriesKeys: ImigSeriesKey[]
  /** Residual = side total − sum of sibling non-residual rows. */
  residual?: boolean
}

/**
 * Display rows. Residuals absorb any leftover leaf after
 * listed components; omit a row only if its series cannot be built.
 */
export const FISCAL_FLOW_ROWS: FiscalRowMapping[] = [
  {
    id: 'aportes',
    label: 'Aportes y contribuciones',
    kind: 'ingreso',
    seriesKeys: ['aportes'],
  },
  {
    id: 'iva',
    label: 'IVA neto de reintegros',
    kind: 'ingreso',
    seriesKeys: ['iva'],
  },
  {
    id: 'ganancias',
    label: 'Ganancias',
    kind: 'ingreso',
    seriesKeys: ['ganancias'],
  },
  {
    id: 'debCred',
    label: 'Débitos y créditos',
    kind: 'ingreso',
    seriesKeys: ['debCred'],
  },
  {
    id: 'otrosTributos',
    label: 'Otros tributos',
    kind: 'ingreso',
    seriesKeys: ['combustibles', 'bienesPersonales', 'impuestosInternos', 'restoTributarios'],
  },
  {
    id: 'otrosIngresosCorrientes',
    label: 'Otros ingresos corrientes',
    kind: 'ingreso',
    seriesKeys: [],
    residual: true,
  },
  {
    id: 'derechosExportacion',
    label: 'Derechos de exportación',
    kind: 'ingreso',
    seriesKeys: ['derechosExportacion'],
  },
  {
    id: 'derechosImportacion',
    label: 'Derechos de importación',
    kind: 'ingreso',
    seriesKeys: ['derechosImportacion'],
  },
  {
    id: 'rentas',
    label: 'Rentas de la propiedad',
    kind: 'ingreso',
    seriesKeys: ['fgsRentas', 'restoRentas'],
  },
  {
    id: 'ingresosCapital',
    label: 'Ingresos de capital',
    kind: 'ingreso',
    seriesKeys: ['ingresosCapital'],
  },
  {
    id: 'jubilaciones',
    label: 'Jubilaciones y pensiones (contributivas)',
    kind: 'gasto',
    seriesKeys: ['jubilaciones'],
  },
  {
    id: 'funcionamiento',
    label: 'Funcionamiento y otros',
    kind: 'gasto',
    seriesKeys: ['salarios', 'otrosFuncionamiento'],
  },
  {
    id: 'intereses',
    label: 'Intereses netos',
    kind: 'gasto',
    seriesKeys: ['intereses'],
  },
  {
    id: 'subsidios',
    label: 'Subsidios económicos',
    kind: 'gasto',
    seriesKeys: ['energia', 'transporte', 'otrasFunciones'],
  },
  {
    id: 'asignaciones',
    label: 'Asignaciones (universales y familiares)',
    kind: 'gasto',
    seriesKeys: ['asignaciones'],
  },
  {
    id: 'pami',
    label: 'PAMI',
    kind: 'gasto',
    seriesKeys: ['pami'],
  },
  {
    id: 'otrosProgramas',
    label: 'Otros programas sociales',
    kind: 'gasto',
    seriesKeys: ['otrosProgramas'],
  },
  {
    id: 'otrosGastos',
    label: 'Otros gastos (capital, transferencias corrientes a provincias y otros)',
    kind: 'gasto',
    seriesKeys: [],
    residual: true,
  },
  {
    id: 'pensionesNc',
    label: 'Pensiones no contributivas',
    kind: 'gasto',
    seriesKeys: ['pensionesNc'],
  },
  {
    id: 'universidades',
    label: 'Universidades',
    kind: 'gasto',
    seriesKeys: ['universidades'],
  },
]

const MONTH_MS = 30 * 24 * 60 * 60 * 1000

function monthKey(isoDate: string): string {
  return isoDate.slice(0, 7)
}

function addMonths(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number) as [number, number]
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

function monthStartIso(ym: string): string {
  return `${ym}-01`
}

function pointsToMap(points: SeriesPoint[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const p of points) {
    if (typeof p.value !== 'number' || !Number.isFinite(p.value)) continue
    map.set(monthKey(p.date), p.value)
  }
  return map
}

/** Inclusive list of YYYY-MM from start to end. */
export function monthRangeInclusive(startYm: string, endYm: string): string[] {
  const out: string[] = []
  let cur = startYm
  while (cur <= endYm) {
    out.push(cur)
    cur = addMonths(cur, 1)
    if (out.length > 240) break
  }
  return out
}

/** Last 12 complete months ending at `endYm` (YYYY-MM). */
export function trailing12Months(endYm: string): string[] {
  return monthRangeInclusive(addMonths(endYm, -11), endYm)
}

export function formatWindowLabel(startYm: string, endYm: string): string {
  const fmt = (ym: string) => {
    const [y, m] = ym.split('-').map(Number) as [number, number]
    const d = new Date(Date.UTC(y, m - 1, 1))
    return new Intl.DateTimeFormat('es-AR', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(d)
  }
  const a = fmt(startYm).replace(/\.$/, '')
  const b = fmt(endYm).replace(/\.$/, '')
  return `${a.charAt(0).toUpperCase()}${a.slice(1)} – ${b.charAt(0).toUpperCase()}${b.slice(1)}`
}

function sumMonths(map: Map<string, number>, months: string[]): number | null {
  let total = 0
  for (const m of months) {
    const v = map.get(m)
    if (v == null) return null
    total += v
  }
  return total
}

function monthlyCclAverages(
  quotes: Array<{ fecha: string; compra: number; venta: number }>,
): Map<string, number> {
  const buckets = new Map<string, number[]>()
  for (const q of quotes) {
    const mid = (q.compra + q.venta) / 2
    if (!Number.isFinite(mid) || mid <= 0) continue
    const key = monthKey(q.fecha)
    const arr = buckets.get(key)
    if (arr) arr.push(mid)
    else buckets.set(key, [mid])
  }
  const out = new Map<string, number>()
  for (const [k, vals] of buckets) {
    out.set(k, vals.reduce((a, b) => a + b, 0) / vals.length)
  }
  return out
}

/**
 * Convert monthly ARS millions → USD, sum window, return billions (USDb).
 * Millones ARS / CCL = millones USD; / 1000 = USDb.
 */
function arsMillionsWindowToUsdB(
  monthlyArsM: Map<string, number>,
  months: string[],
  cclByMonth: Map<string, number>,
): number | null {
  let usdMillions = 0
  for (const m of months) {
    const arsM = monthlyArsM.get(m)
    const ccl = cclByMonth.get(m)
    if (arsM == null || ccl == null || ccl <= 0) return null
    usdMillions += arsM / ccl
  }
  return usdMillions / 1000
}

function buildMonthlySum(
  maps: Map<string, number>[],
  months: string[],
): Map<string, number> | null {
  const out = new Map<string, number>()
  for (const m of months) {
    let sum = 0
    for (const map of maps) {
      const v = map.get(m)
      if (v == null) return null
      sum += v
    }
    out.set(m, sum)
  }
  return out
}

function imigSeriesIds(): string[] {
  const ids = new Set<string>()
  for (const key of [...IMIG_INGRESO_LEAF_KEYS, ...IMIG_GASTO_LEAF_KEYS]) {
    ids.add(IMIG_SERIES[key])
  }
  ids.add(IMIG_SERIES.resultadoFinanciero)
  ids.add(IMIG_SERIES.resultadoPrimario)
  return Array.from(ids)
}

async function fetchSeriesMaps(
  ids: string[],
): Promise<Map<string, Map<string, number>>> {
  const chunkSize = 15
  const maps = new Map<string, Map<string, number>>()
  for (let i = 0; i < ids.length; i += chunkSize) {
    const chunk = ids.slice(i, i + chunkSize)
    const { series } = await seriesGet(chunk, { sort: 'asc' })
    chunk.forEach((id, idx) => {
      maps.set(id, pointsToMap(series[idx] ?? []))
    })
  }
  return maps
}

function windowComplete(
  maps: Map<string, Map<string, number>>,
  endYm: string,
): boolean {
  const months = trailing12Months(endYm)
  for (const key of [...IMIG_INGRESO_LEAF_KEYS, ...IMIG_GASTO_LEAF_KEYS]) {
    const map = maps.get(IMIG_SERIES[key])
    if (!map || sumMonths(map, months) == null) return false
  }
  return true
}

function computeAvailableEnds(
  maps: Map<string, Map<string, number>>,
): string[] {
  const ref = maps.get(IMIG_SERIES.resultadoFinanciero)
  if (!ref) return []
  // Walk newest → oldest; stop after first gap once we have started collecting.
  const sorted = Array.from(ref.keys()).sort().reverse()
  const availableEnds: string[] = []
  for (const ym of sorted) {
    if (windowComplete(maps, ym)) availableEnds.push(ym)
    else if (availableEnds.length > 0) break
  }
  return availableEnds.reverse()
}

function mapFor(maps: Map<string, Map<string, number>>, key: ImigSeriesKey) {
  return maps.get(IMIG_SERIES[key]) ?? new Map<string, number>()
}

function rowMonthly(
  mapping: FiscalRowMapping,
  maps: Map<string, Map<string, number>>,
  months: string[],
  residualMonthly: Map<string, number> | null,
): Map<string, number> | null {
  if (mapping.residual) return residualMonthly
  const leafMaps = mapping.seriesKeys.map((k) => mapFor(maps, k))
  return buildMonthlySum(leafMaps, months)
}

export async function fetchFiscalFlowRaw() {
  // Fetch PIB alone: mixing quarterly + monthly ids collapses Series API to quarters.
  const [imigMaps, pibResult, cclHistory] = await Promise.all([
    fetchSeriesMaps(imigSeriesIds()),
    seriesGet([PIB_NOMINAL_SERIES_ID], { sort: 'asc' }),
    fetchDolarCasa('contadoconliqui'),
  ])
  const maps = imigMaps
  maps.set(PIB_NOMINAL_SERIES_ID, pointsToMap(pibResult.series[0] ?? []))
  const availableEnds = computeAvailableEnds(maps)
  return { maps, availableEnds, cclByMonth: monthlyCclAverages(cclHistory) }
}

export function computeFiscalFlowSnapshot(
  maps: Map<string, Map<string, number>>,
  cclByMonth: Map<string, number>,
  availableEnds: string[],
  endYm: string,
): FiscalFlowSnapshot {
  if (!availableEnds.includes(endYm)) {
    throw new Error(`Ventana no disponible para ${endYm}`)
  }
  const months = trailing12Months(endYm)
  const startYm = months[0]!
  const windowLabel = formatWindowLabel(startYm, endYm)

  const ingresoLeafMaps = IMIG_INGRESO_LEAF_KEYS.map((k) => mapFor(maps, k))
  const gastoLeafMaps = IMIG_GASTO_LEAF_KEYS.map((k) => mapFor(maps, k))
  const ingresosMonthly = buildMonthlySum(ingresoLeafMaps, months)
  const gastosMonthly = buildMonthlySum(gastoLeafMaps, months)
  if (!ingresosMonthly || !gastosMonthly) {
    throw new Error('Faltan meses IMIG en la ventana seleccionada')
  }

  const ingresosArsM = sumMonths(ingresosMonthly, months)!
  const gastosArsM = sumMonths(gastosMonthly, months)!
  const finMap = maps.get(IMIG_SERIES.resultadoFinanciero) ?? new Map()
  const priMap = maps.get(IMIG_SERIES.resultadoPrimario) ?? new Map()
  const intMap = mapFor(maps, 'intereses')
  const financieroArsM = sumMonths(finMap, months)
  const primarioArsM = sumMonths(priMap, months)
  const interesesArsM = sumMonths(intMap, months)
  if (financieroArsM == null || primarioArsM == null || interesesArsM == null) {
    throw new Error('Faltan series de resultado IMIG en la ventana')
  }

  const checkDiff = ingresosArsM - gastosArsM - financieroArsM
  const sanityCheck = {
    ingresosMinusGastosArsM: ingresosArsM - gastosArsM,
    resultadoFinancieroArsM: financieroArsM,
    diffArsM: checkDiff,
    ok: Math.abs(checkDiff) < 1, // within 1 millón ARS (rounding)
  }

  // Residuals month-by-month
  const ingresoNonResidual = FISCAL_FLOW_ROWS.filter((r) => r.kind === 'ingreso' && !r.residual)
  const gastoNonResidual = FISCAL_FLOW_ROWS.filter((r) => r.kind === 'gasto' && !r.residual)

  const otrosIngMonthly = new Map<string, number>()
  const otrosGasMonthly = new Map<string, number>()
  for (const m of months) {
    let listedIng = 0
    for (const row of ingresoNonResidual) {
      const mm = rowMonthly(row, maps, [m], null)
      if (!mm) throw new Error(`Sin datos para ${row.id} en ${m}`)
      listedIng += mm.get(m) ?? 0
    }
    otrosIngMonthly.set(m, (ingresosMonthly.get(m) ?? 0) - listedIng)

    let listedGas = 0
    for (const row of gastoNonResidual) {
      const mm = rowMonthly(row, maps, [m], null)
      if (!mm) throw new Error(`Sin datos para ${row.id} en ${m}`)
      listedGas += mm.get(m) ?? 0
    }
    otrosGasMonthly.set(m, (gastosMonthly.get(m) ?? 0) - listedGas)
  }

  const pibMap = maps.get(PIB_NOMINAL_SERIES_ID) ?? new Map()
  // Prefer canonical quarter-start months; fall back to all points if sparse.
  const quarterStarts = Array.from(pibMap.keys())
    .filter((k) => {
      const month = Number(k.slice(5, 7))
      return month === 1 || month === 4 || month === 7 || month === 10
    })
    .sort()
  const pibQuarters =
    quarterStarts.length >= 4 ? quarterStarts : Array.from(pibMap.keys()).sort()
  const latest4 = pibQuarters.slice(-4)
  if (latest4.length < 4) {
    throw new Error(
      `PIB nominal: se necesitan 4 trimestres (serie ${PIB_NOMINAL_SERIES_ID}, hay ${latest4.length})`,
    )
  }
  let gdpSum = 0
  for (const q of latest4) {
    const v = pibMap.get(q)
    if (v == null) throw new Error(`PIB faltante en ${q}`)
    gdpSum += v
  }
  // Series levels ≈ annual GDP each quarter; mean of 4Q ≈ annual PIB.
  const gdpArsM = gdpSum / 4

  const pctPbi = (arsM: number) => (gdpArsM > 0 ? (arsM / gdpArsM) * 100 : NaN)

  const buildRow = (
    mapping: FiscalRowMapping,
    residual: Map<string, number> | null,
  ): FiscalFlowRow | null => {
    const monthly = rowMonthly(mapping, maps, months, residual)
    if (!monthly) return null
    const arsM = sumMonths(monthly, months)
    if (arsM == null) return null
    const usdB = arsMillionsWindowToUsdB(monthly, months, cclByMonth)
    if (usdB == null) return null
    return {
      id: mapping.id,
      label: mapping.label,
      kind: mapping.kind,
      arsMillones: arsM,
      usdBillions: usdB,
      pctPbi: pctPbi(arsM),
      seriesIds: mapping.residual
        ? ['(residual)']
        : mapping.seriesKeys.map((k) => IMIG_SERIES[k]),
    }
  }

  const ingresos: FiscalFlowRow[] = []
  const gastos: FiscalFlowRow[] = []
  for (const mapping of FISCAL_FLOW_ROWS) {
    const residual =
      mapping.id === 'otrosIngresosCorrientes'
        ? otrosIngMonthly
        : mapping.id === 'otrosGastos'
          ? otrosGasMonthly
          : null
    const row = buildRow(mapping, residual)
    if (!row) continue
    if (mapping.kind === 'ingreso') ingresos.push(row)
    else gastos.push(row)
  }

  // Sort by absolute USD descending for visual density
  ingresos.sort((a, b) => Math.abs(b.usdBillions) - Math.abs(a.usdBillions))
  gastos.sort((a, b) => Math.abs(b.usdBillions) - Math.abs(a.usdBillions))

  const ingresosUsdB = arsMillionsWindowToUsdB(ingresosMonthly, months, cclByMonth)
  const gastosUsdB = arsMillionsWindowToUsdB(gastosMonthly, months, cclByMonth)
  const financieroMonthly = new Map<string, number>()
  const primarioMonthly = new Map<string, number>()
  const interesesMonthly = new Map<string, number>()
  const gastoPrimarioMonthly = new Map<string, number>()
  for (const m of months) {
    financieroMonthly.set(m, finMap.get(m)!)
    primarioMonthly.set(m, priMap.get(m)!)
    interesesMonthly.set(m, intMap.get(m)!)
    gastoPrimarioMonthly.set(m, (gastosMonthly.get(m) ?? 0) - (intMap.get(m) ?? 0))
  }
  const financieroUsdB = arsMillionsWindowToUsdB(financieroMonthly, months, cclByMonth)
  const primarioUsdB = arsMillionsWindowToUsdB(primarioMonthly, months, cclByMonth)
  const interesesUsdB = arsMillionsWindowToUsdB(interesesMonthly, months, cclByMonth)
  const gastoPrimarioArsM = gastosArsM - interesesArsM
  const gastoPrimarioUsdB = arsMillionsWindowToUsdB(
    gastoPrimarioMonthly,
    months,
    cclByMonth,
  )

  if (
    ingresosUsdB == null ||
    gastosUsdB == null ||
    financieroUsdB == null ||
    primarioUsdB == null ||
    interesesUsdB == null ||
    gastoPrimarioUsdB == null
  ) {
    throw new Error('Falta promedio CCL mensual para algún mes de la ventana')
  }

  const totals: FiscalFlowTotals = {
    ingresos: {
      arsMillones: ingresosArsM,
      usdBillions: ingresosUsdB,
      pctPbi: pctPbi(ingresosArsM),
    },
    gastos: {
      arsMillones: gastosArsM,
      usdBillions: gastosUsdB,
      pctPbi: pctPbi(gastosArsM),
    },
    resultadoFinanciero: {
      arsMillones: financieroArsM,
      usdBillions: financieroUsdB,
      pctPbi: pctPbi(financieroArsM),
    },
    gastoPrimario: {
      arsMillones: gastoPrimarioArsM,
      usdBillions: gastoPrimarioUsdB,
      pctPbi: pctPbi(gastoPrimarioArsM),
    },
    superavitPrimario: {
      arsMillones: primarioArsM,
      usdBillions: primarioUsdB,
      pctPbi: pctPbi(primarioArsM),
    },
    interesesNetos: {
      arsMillones: interesesArsM,
      usdBillions: interesesUsdB,
      pctPbi: pctPbi(interesesArsM),
    },
  }

  return {
    endYm,
    startYm,
    months,
    windowLabel,
    ingresos,
    gastos,
    totals,
    gdp: {
      seriesId: PIB_NOMINAL_SERIES_ID,
      quarters: latest4.map((q) => monthStartIso(q)),
      arsMillones: gdpArsM,
    },
    sanityCheck,
    availableEnds,
    updatedAt: monthStartIso(endYm),
    unitsNote:
      'IMIG en millones de pesos; USD corrientes vía promedio mensual CCL (sin ajuste por IPC EE.UU.).',
  }
}

export async function fetchFiscalFlow(endYm?: string): Promise<FiscalFlowSnapshot> {
  const { maps, availableEnds, cclByMonth } = await fetchFiscalFlowRaw()
  if (availableEnds.length === 0) {
    throw new Error('No hay ventanas IMIG de 12 meses completas')
  }
  const end = endYm && availableEnds.includes(endYm) ? endYm : availableEnds[availableEnds.length - 1]!
  return computeFiscalFlowSnapshot(maps, cclByMonth, availableEnds, end)
}

/** Soft freshness hint for cache (IMIG monthly). */
export const FISCAL_FLOW_STALE_MS = 24 * 60 * 60 * 1000

export { MONTH_MS }
