import { apiGet, API_BASE_URL } from '@/services/api'
import {
  PresupuestoEjecucionSchema,
  PresupuestoFinalidadSchema,
  PresupuestoProvinciaSerieSchema,
  PresupuestoProvinciasIndexSchema,
  PresupuestoProvinciasYearSchema,
  type PresupuestoEjecucion,
  type PresupuestoFinalidad,
  type PresupuestoProvinciaSerie,
  type PresupuestoProvinciasIndex,
  type PresupuestoProvinciasYear,
} from '@/types/presupuesto'

export const PRESUPUESTO_ENDPOINTS = {
  ejecucion: `${API_BASE_URL}/finanzas/presupuesto/ejecucion`,
  finalidad: `${API_BASE_URL}/finanzas/presupuesto/finalidad`,
  provincias: `${API_BASE_URL}/finanzas/presupuesto/provincias`,
  provinciasAnio: (anio: number) =>
    `${API_BASE_URL}/finanzas/presupuesto/provincias/${anio}`,
  provinciasSerie: (id: string) =>
    `${API_BASE_URL}/finanzas/presupuesto/provincias/series/${encodeURIComponent(id)}`,
} as const

export const PRESUPUESTO_SOURCES = {
  ejecucion: { name: 'ArgentinaDatos' as const, url: PRESUPUESTO_ENDPOINTS.ejecucion },
  finalidad: { name: 'ArgentinaDatos' as const, url: PRESUPUESTO_ENDPOINTS.finalidad },
  provincias: { name: 'ArgentinaDatos' as const, url: PRESUPUESTO_ENDPOINTS.provincias },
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

export async function fetchPresupuestoEjecucion(): Promise<PresupuestoEjecucion> {
  const raw = await apiGet<unknown>('/finanzas/presupuesto/ejecucion')
  return parseOrThrow(PresupuestoEjecucionSchema, raw, 'finanzas/presupuesto/ejecucion')
}

export async function fetchPresupuestoFinalidad(): Promise<PresupuestoFinalidad> {
  const raw = await apiGet<unknown>('/finanzas/presupuesto/finalidad')
  return parseOrThrow(PresupuestoFinalidadSchema, raw, 'finanzas/presupuesto/finalidad')
}

export async function fetchPresupuestoProvinciasIndex(): Promise<PresupuestoProvinciasIndex> {
  const raw = await apiGet<unknown>('/finanzas/presupuesto/provincias')
  return parseOrThrow(
    PresupuestoProvinciasIndexSchema,
    raw,
    'finanzas/presupuesto/provincias',
  )
}

export async function fetchPresupuestoProvinciasAnio(
  anio: number,
): Promise<PresupuestoProvinciasYear> {
  const raw = await apiGet<unknown>(`/finanzas/presupuesto/provincias/${anio}`)
  return parseOrThrow(
    PresupuestoProvinciasYearSchema,
    raw,
    `finanzas/presupuesto/provincias/${anio}`,
  )
}

export async function fetchPresupuestoProvinciaSerie(
  id: string,
): Promise<PresupuestoProvinciaSerie> {
  const raw = await apiGet<unknown>(
    `/finanzas/presupuesto/provincias/series/${encodeURIComponent(id)}`,
  )
  return parseOrThrow(
    PresupuestoProvinciaSerieSchema,
    raw,
    `finanzas/presupuesto/provincias/series/${id}`,
  )
}
