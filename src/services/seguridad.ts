import { apiGet, API_BASE_URL } from '@/services/api'
import {
  DelitoSerieSchema,
  DelitoTipoSchema,
  DelitosDepartamentosYearSchema,
  DelitosIndexSchema,
  DelitosProvinciasYearSchema,
  type DelitoSerie,
  type DelitoTipo,
  type DelitosIndex,
  type DelitosLevel,
  type DelitosYear,
} from '@/types/seguridad'

export const SEGURIDAD_ENDPOINTS = {
  tipos: `${API_BASE_URL}/seguridad/delitos/tipos`,
  departamentos: `${API_BASE_URL}/seguridad/delitos/departamentos`,
  departamentosAnio: (anio: number) =>
    `${API_BASE_URL}/seguridad/delitos/departamentos/${anio}`,
  provincias: `${API_BASE_URL}/seguridad/delitos/provincias`,
  provinciasAnio: (anio: number) =>
    `${API_BASE_URL}/seguridad/delitos/provincias/${anio}`,
  series: (level: DelitosLevel, id: string) =>
    `${API_BASE_URL}/seguridad/delitos/series/${level}/${id}`,
} as const

export const SEGURIDAD_SOURCES = {
  tipos: { name: 'ArgentinaDatos' as const, url: SEGURIDAD_ENDPOINTS.tipos },
  departamentos: {
    name: 'ArgentinaDatos' as const,
    url: SEGURIDAD_ENDPOINTS.departamentos,
  },
  provincias: {
    name: 'ArgentinaDatos' as const,
    url: SEGURIDAD_ENDPOINTS.provincias,
  },
  series: {
    name: 'ArgentinaDatos' as const,
    url: `${API_BASE_URL}/seguridad/delitos/series`,
  },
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

export async function fetchDelitosTipos(): Promise<DelitoTipo[]> {
  const raw = await apiGet<unknown>('/seguridad/delitos/tipos')
  const parsed = DelitoTipoSchema.array().safeParse(raw)
  if (!parsed.success) {
    throw new Error(
      `Invalid seguridad/delitos/tipos response: ${parsed.error.message}`,
    )
  }
  return parsed.data
}

export async function fetchDelitosDepartamentosIndex(): Promise<DelitosIndex> {
  const raw = await apiGet<unknown>('/seguridad/delitos/departamentos')
  return parseOrThrow(
    DelitosIndexSchema,
    raw,
    'seguridad/delitos/departamentos',
  )
}

export async function fetchDelitosProvinciasIndex(): Promise<DelitosIndex> {
  const raw = await apiGet<unknown>('/seguridad/delitos/provincias')
  return parseOrThrow(DelitosIndexSchema, raw, 'seguridad/delitos/provincias')
}

export async function fetchDelitosDepartamentosAnio(
  anio: number,
): Promise<DelitosYear> {
  const raw = await apiGet<unknown>(`/seguridad/delitos/departamentos/${anio}`)
  const parsed = parseOrThrow(
    DelitosDepartamentosYearSchema,
    raw,
    `seguridad/delitos/departamentos/${anio}`,
  )
  return {
    anio: parsed.anio,
    fuente: parsed.fuente,
    licencia: parsed.licencia,
    actualizado: parsed.actualizado,
    poblacionAnio: parsed.poblacionAnio,
    tasaBase: parsed.tasaBase,
    residual: parsed.residual,
    totales: parsed.totales,
    unidades: parsed.departamentos,
  }
}

export async function fetchDelitosProvinciasAnio(
  anio: number,
): Promise<DelitosYear> {
  const raw = await apiGet<unknown>(`/seguridad/delitos/provincias/${anio}`)
  const parsed = parseOrThrow(
    DelitosProvinciasYearSchema,
    raw,
    `seguridad/delitos/provincias/${anio}`,
  )
  return {
    anio: parsed.anio,
    fuente: parsed.fuente,
    licencia: parsed.licencia,
    actualizado: parsed.actualizado,
    poblacionAnio: parsed.poblacionAnio,
    tasaBase: parsed.tasaBase,
    residual: parsed.residual,
    totales: parsed.totales,
    unidades: parsed.provincias,
  }
}

export async function fetchDelitosAnio(
  level: DelitosLevel,
  anio: number,
): Promise<DelitosYear> {
  return level === 'provincias'
    ? fetchDelitosProvinciasAnio(anio)
    : fetchDelitosDepartamentosAnio(anio)
}

export async function fetchDelitosIndex(level: DelitosLevel): Promise<DelitosIndex> {
  return level === 'provincias'
    ? fetchDelitosProvinciasIndex()
    : fetchDelitosDepartamentosIndex()
}

export async function fetchDelitosSerie(
  level: DelitosLevel,
  id: string,
): Promise<DelitoSerie> {
  const raw = await apiGet<unknown>(
    `/seguridad/delitos/series/${level}/${encodeURIComponent(id)}`,
  )
  return parseOrThrow(
    DelitoSerieSchema,
    raw,
    `seguridad/delitos/series/${level}/${id}`,
  )
}
