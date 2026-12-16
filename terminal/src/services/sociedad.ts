import { SERIES_API_URL, seriesGet, type SeriesPoint } from '@/services/api'
import type { SeriesBundle, SeriesMeta, SeriesStats } from '@/types/sociedad'
import { SeriesPointSchema } from '@/types/sociedad'

const SERIES_BASE = 'https://apis.datos.gob.ar/series/api/series/'

export const SOCIEDAD_SERIES = {
  desempleo: '42.3_EPH_PUNTUATAL_0_M_30',
  actividad: '43.2_ECTAT_0_T_33',
  empleo: '44.2_ECTET_0_T_30',
  pobrezaPersonas: '64.2_POBLACION_NUA_0_0_34_74',
  pobrezaHogares: '63.2_HOGARES_PONUA_0_0_33_21',
  lineaPobreza: '150.1_LA_POBREZA_0_D_13',
  lineaIndigencia: '150.1_LA_INDICIA_0_D_16',
  poblacionAnual: '9.1_POB_2004_A_9',
  poblacionTrimestral: '9.2_P_2004_T_9',
  salarios: '149.1_TL_INDIIOS_OCTU_0_21',
  ripte: '158.1_REPTE_0_0_5',
  ipc: '148.3_INIVELNAL_DICI_M_26',
} as const

type SociedadSeriesKey = keyof typeof SOCIEDAD_SERIES

const META: Record<SociedadSeriesKey, Omit<SeriesMeta, 'id' | 'sourceUrl' | 'apiUrl'>> = {
  desempleo: {
    name: 'Desocupación',
    description: 'Tasa de desocupación total (EPH continua)',
    unit: '%',
    frequency: 'Trimestral',
    agency: 'datos.gob.ar',
    asRatio: true,
  },
  actividad: {
    name: 'Actividad',
    description: 'Tasa de actividad total (EPH continua)',
    unit: '%',
    frequency: 'Trimestral',
    agency: 'datos.gob.ar',
    asRatio: true,
  },
  empleo: {
    name: 'Empleo',
    description: 'Tasa de empleo total (EPH continua)',
    unit: '%',
    frequency: 'Trimestral',
    agency: 'datos.gob.ar',
    asRatio: true,
  },
  pobrezaPersonas: {
    name: 'Pobreza (personas)',
    description: 'Población bajo la línea de pobreza',
    unit: '%',
    frequency: 'Semestral',
    agency: 'datos.gob.ar',
    asRatio: true,
  },
  pobrezaHogares: {
    name: 'Pobreza (hogares)',
    description: 'Hogares bajo la línea de pobreza',
    unit: '%',
    frequency: 'Semestral',
    agency: 'datos.gob.ar',
    asRatio: true,
  },
  lineaPobreza: {
    name: 'Línea de pobreza',
    description: 'Canasta básica total por adulto equivalente (ARS)',
    unit: 'ARS',
    frequency: 'Mensual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  lineaIndigencia: {
    name: 'Línea de indigencia',
    description: 'Canasta básica alimentaria por adulto equivalente (ARS)',
    unit: 'ARS',
    frequency: 'Mensual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  poblacionAnual: {
    name: 'Población',
    description: 'Población de Argentina (estimación anual)',
    unit: 'hab.',
    frequency: 'Anual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  poblacionTrimestral: {
    name: 'Población (trimestral)',
    description: 'Población de Argentina (estimación trimestral)',
    unit: 'hab.',
    frequency: 'Trimestral',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  salarios: {
    name: 'Índice de salarios',
    description: 'Índice de salarios (base oct-2016)',
    unit: 'índice',
    frequency: 'Mensual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  ripte: {
    name: 'RIPTE',
    description: 'Remuneración Imponible Promedio de los Trabajadores Estables',
    unit: 'ARS',
    frequency: 'Mensual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  ipc: {
    name: 'IPC nacional',
    description: 'Índice de Precios al Consumidor (base dic-2016)',
    unit: 'índice',
    frequency: 'Mensual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
}

function seriesApiUrl(id: string): string {
  return `${SERIES_BASE}?ids=${encodeURIComponent(id)}&sort=desc&limit=5000`
}

function buildMeta(key: SociedadSeriesKey): SeriesMeta {
  const base = META[key]
  const id = SOCIEDAD_SERIES[key]
  return {
    ...base,
    id,
    sourceUrl: 'https://www.indec.gob.ar/',
    apiUrl: seriesApiUrl(id),
  }
}

function validatePoints(points: SeriesPoint[]): SeriesPoint[] {
  return points.map((p) => SeriesPointSchema.parse(p))
}

export async function fetchSociedadSeries(key: SociedadSeriesKey): Promise<SeriesBundle> {
  const id = SOCIEDAD_SERIES[key]
  const { series } = await seriesGet([id])
  return {
    meta: buildMeta(key),
    points: validatePoints(series[0] ?? []),
  }
}

/** Finite numeric points only, ascending by date. */
export function numericPoints(points: SeriesPoint[]): Array<{ date: string; value: number }> {
  return points
    .filter((p): p is { date: string; value: number } => p.value != null && Number.isFinite(p.value))
    .slice()
}

export function computeSeriesStats(points: SeriesPoint[]): SeriesStats {
  const nums = numericPoints(points)
  if (nums.length === 0) {
    return {
      last: null,
      lastDate: null,
      previous: null,
      previousDate: null,
      delta: null,
      deltaPct: null,
      min: null,
      max: null,
      count: 0,
    }
  }
  const last = nums[nums.length - 1]!
  const previous = nums.length > 1 ? nums[nums.length - 2]! : null
  const values = nums.map((p) => p.value)
  const delta = previous ? last.value - previous.value : null
  const deltaPct =
    previous && previous.value !== 0 ? (last.value - previous.value) / Math.abs(previous.value) : null
  return {
    last: last.value,
    lastDate: last.date,
    previous: previous?.value ?? null,
    previousDate: previous?.date ?? null,
    delta,
    deltaPct,
    min: Math.min(...values),
    max: Math.max(...values),
    count: nums.length,
  }
}

/**
 * Real wage index = (índice salarios / IPC) for overlapping months.
 * Bases differ (oct-2016 vs dic-2016); useful for Δ%, not absolute level.
 */
export function computeSalarioReal(
  salarios: SeriesPoint[],
  ipc: SeriesPoint[],
): SeriesBundle {
  const ipcMap = new Map(
    numericPoints(ipc).map((p) => [p.date.slice(0, 7), p] as const),
  )
  const points: SeriesPoint[] = []
  for (const s of numericPoints(salarios)) {
    const ipcPoint = ipcMap.get(s.date.slice(0, 7))
    if (!ipcPoint || ipcPoint.value === 0) continue
    points.push({ date: s.date, value: (s.value / ipcPoint.value) * 100 })
  }
  return {
    meta: {
      id: 'salario-real-computado',
      name: 'Salario real (índice)',
      description: 'Índice de salarios / IPC × 100 (solapamiento mensual)',
      unit: 'índice',
      frequency: 'Mensual',
      agency: 'datos.gob.ar',
      sourceUrl: 'https://www.indec.gob.ar/',
      apiUrl: SERIES_API_URL,
      asRatio: false,
    },
    points,
  }
}

export async function fetchDesempleo(): Promise<SeriesBundle> {
  return fetchSociedadSeries('desempleo')
}

export async function fetchActividad(): Promise<SeriesBundle> {
  return fetchSociedadSeries('actividad')
}

export async function fetchEmpleo(): Promise<SeriesBundle> {
  return fetchSociedadSeries('empleo')
}

export async function fetchPobrezaPersonas(): Promise<SeriesBundle> {
  return fetchSociedadSeries('pobrezaPersonas')
}

export async function fetchPobrezaHogares(): Promise<SeriesBundle> {
  return fetchSociedadSeries('pobrezaHogares')
}

export async function fetchLineaPobreza(): Promise<SeriesBundle> {
  return fetchSociedadSeries('lineaPobreza')
}

export async function fetchLineaIndigencia(): Promise<SeriesBundle> {
  return fetchSociedadSeries('lineaIndigencia')
}

export async function fetchPoblacion(mode: 'anual' | 'trimestral' = 'anual'): Promise<SeriesBundle> {
  return fetchSociedadSeries(mode === 'anual' ? 'poblacionAnual' : 'poblacionTrimestral')
}

export async function fetchSalarios(): Promise<SeriesBundle> {
  return fetchSociedadSeries('salarios')
}

export async function fetchRipte(): Promise<SeriesBundle> {
  return fetchSociedadSeries('ripte')
}

export async function fetchIpc(): Promise<SeriesBundle> {
  return fetchSociedadSeries('ipc')
}

export async function fetchSalarioReal(): Promise<SeriesBundle> {
  const [salarios, ipc] = await Promise.all([fetchSalarios(), fetchIpc()])
  return computeSalarioReal(salarios.points, ipc.points)
}

export function seriesToCsv(bundle: SeriesBundle): string {
  const header = 'fecha,valor'
  const rows = bundle.points.map((p) => `${p.date},${p.value ?? ''}`)
  return [header, ...rows].join('\n')
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export { SERIES_API_URL }
