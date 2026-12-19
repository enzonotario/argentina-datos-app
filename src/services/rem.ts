import { z } from 'zod'
import { API_BASE_URL, apiGet } from '@/services/api'
import { RemCatalogSchema, RemFilaSchema, type RemFila } from '@/types/rem'

export const REM_IPC_INDICADOR =
  'Precios minoristas (IPC nivel general-Nacional; INDEC)'

export const REM_SHORT_NAME: Record<string, string> = {
  [REM_IPC_INDICADOR]: 'IPC',
  'Precios minoristas (IPC núcleo-Nacional; INDEC)': 'IPC núcleo',
  'Tipo de cambio nominal': 'Tipo de cambio',
  'Tasa de interés (TAMAR)': 'TAMAR',
  'PIB a precios constantes': 'PIB',
  'Desocupación abierta': 'Desocupación',
  Exportaciones: 'Exportaciones',
  Importaciones: 'Importaciones',
  'Resultado Primario del SPNF': 'Resultado primario',
}

export const REM_KPI_ORDER = [
  REM_IPC_INDICADOR,
  'Tipo de cambio nominal',
  'Desocupación abierta',
  'Tasa de interés (TAMAR)',
  'PIB a precios constantes',
  'Resultado Primario del SPNF',
] as const

export const REM_ENDPOINTS = {
  catalog: `${API_BASE_URL}/finanzas/rem`,
  ultimo: `${API_BASE_URL}/finanzas/rem/ultimo`,
  mes: (year: string, month: string) =>
    `${API_BASE_URL}/finanzas/rem/${year}/${month}`,
} as const

export const REM_SOURCES = {
  catalog: { name: 'ArgentinaDatos' as const, url: REM_ENDPOINTS.catalog },
  ultimo: { name: 'ArgentinaDatos' as const, url: REM_ENDPOINTS.ultimo },
  mes: (year: string, month: string) => ({
    name: 'ArgentinaDatos' as const,
    url: REM_ENDPOINTS.mes(year, month),
  }),
} as const

const MONTH_PATH = /^\/finanzas\/rem\/(\d{4})\/(\d{2})$/

export interface RemPeriod {
  path: string
  year: string
  month: string
  label: string
}

function parseArray<T>(schema: z.ZodType<T>, data: unknown, label: string): T[] {
  const parsed = z.array(schema).safeParse(data)
  if (!parsed.success) {
    throw new Error(`Invalid ${label} response: ${parsed.error.message}`)
  }
  return parsed.data
}

export function remMonthFromPath(path: string): RemPeriod | null {
  const match = path.match(MONTH_PATH)
  if (!match) return null
  const year = match[1]!
  const month = match[2]!
  return { path, year, month, label: `${year}-${month}` }
}

export function remShortName(indicador: string): string {
  return REM_SHORT_NAME[indicador] ?? indicador
}

export function remValue(row: RemFila): number | null {
  if (row.mediana != null && Number.isFinite(row.mediana)) return row.mediana
  if (row.promedio != null && Number.isFinite(row.promedio)) return row.promedio
  return null
}

export async function fetchRemCatalog(): Promise<string[]> {
  const raw = await apiGet<unknown>('/finanzas/rem')
  const parsed = RemCatalogSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`Invalid finanzas/rem response: ${parsed.error.message}`)
  }
  return parsed.data
}

export async function fetchRemUltimo(): Promise<RemFila[]> {
  const raw = await apiGet<unknown>('/finanzas/rem/ultimo')
  return parseArray(RemFilaSchema, raw, 'finanzas/rem/ultimo')
}

export async function fetchRemMes(year: string, month: string): Promise<RemFila[]> {
  const raw = await apiGet<unknown>(`/finanzas/rem/${year}/${month}`)
  return parseArray(RemFilaSchema, raw, `finanzas/rem/${year}/${month}`)
}

export function remPeriodsFromCatalog(paths: string[]): RemPeriod[] {
  return paths
    .map(remMonthFromPath)
    .filter((p): p is RemPeriod => p != null)
}

/** Last `count` monthly reports, oldest first. */
export function latestRemPeriods(paths: string[], count: number): RemPeriod[] {
  return remPeriodsFromCatalog(paths)
    .slice()
    .sort((a, b) => a.label.localeCompare(b.label))
    .slice(-count)
}

export function remTodos(rows: RemFila[]): RemFila[] {
  return rows.filter((r) => r.muestra === 'todos')
}

export function remSerie(
  rows: RemFila[],
  indicador: string,
  periodoTipo: string,
): RemFila[] {
  return remTodos(rows)
    .filter(
      (r) =>
        r.indicador === indicador &&
        r.periodoTipo === periodoTipo &&
        r.promedio != null,
    )
    .sort((a, b) =>
      (a.periodoDesde || a.periodo).localeCompare(b.periodoDesde || b.periodo),
    )
}

export function remLatest(
  rows: RemFila[],
  indicador: string,
  preferTipos: string[] = ['anual', 'proximos_12_meses', 'mensual', 'trimestral'],
): RemFila | null {
  for (const tipo of preferTipos) {
    const serie = remSerie(rows, indicador, tipo)
    if (serie.length) return serie.at(-1)!
  }
  return null
}
