import { apiGet, API_BASE_URL } from '@/services/api'
import {
  CerPuntoSchema,
  EjecucionIndexSchema,
  EjecucionSerieSchema,
  EjecucionYearSchema,
  type CerPunto,
  type EjecucionIndex,
  type EjecucionSerie,
  type EjecucionYear,
} from '@/types/ejecucion-provincial'

export const EJECUCION_ENDPOINTS = {
  index: `${API_BASE_URL}/finanzas/provincias/ejecucion`,
  anio: (anio: number) =>
    `${API_BASE_URL}/finanzas/provincias/ejecucion/${anio}`,
  serie: (id: string) =>
    `${API_BASE_URL}/finanzas/provincias/ejecucion/series/${encodeURIComponent(id)}`,
  cer: `${API_BASE_URL}/finanzas/indices/cer`,
} as const

export const EJECUCION_SOURCES = {
  index: { name: 'ArgentinaDatos' as const, url: EJECUCION_ENDPOINTS.index },
  anio: { name: 'ArgentinaDatos' as const, url: EJECUCION_ENDPOINTS.index },
  cer: { name: 'ArgentinaDatos' as const, url: EJECUCION_ENDPOINTS.cer },
} as const

function parseOrThrow<T>(
  schema: { parse: (data: unknown) => T },
  data: unknown,
  label: string,
): T {
  try {
    return schema.parse(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(`Invalid ${label} response: ${message}`, { cause: err })
  }
}

export async function fetchEjecucionIndex(): Promise<EjecucionIndex> {
  const raw = await apiGet<unknown>('/finanzas/provincias/ejecucion')
  return parseOrThrow(EjecucionIndexSchema, raw, 'finanzas/provincias/ejecucion')
}

export async function fetchEjecucionAnio(anio: number): Promise<EjecucionYear> {
  const raw = await apiGet<unknown>(`/finanzas/provincias/ejecucion/${anio}`)
  return parseOrThrow(
    EjecucionYearSchema,
    raw,
    `finanzas/provincias/ejecucion/${anio}`,
  )
}

export async function fetchEjecucionSerie(id: string): Promise<EjecucionSerie> {
  const raw = await apiGet<unknown>(
    `/finanzas/provincias/ejecucion/series/${encodeURIComponent(id)}`,
  )
  return parseOrThrow(
    EjecucionSerieSchema,
    raw,
    `finanzas/provincias/ejecucion/series/${id}`,
  )
}

export async function fetchCer(): Promise<CerPunto[]> {
  const raw = await apiGet<unknown>('/finanzas/indices/cer')
  const parsed = CerPuntoSchema.array().safeParse(raw)
  if (!parsed.success) {
    throw new Error(
      `Invalid finanzas/indices/cer response: ${parsed.error.message}`,
    )
  }
  return parsed.data
}
