import { apiGet, API_BASE_URL } from '@/services/api'
import {
  DepartamentosIndiceSchema,
  GeoFeatureCollectionSchema,
  PoblacionDepartamentoSchema,
  PoblacionDepartamentosIndexSchema,
  type DepartamentosIndice,
  type GeoFeatureCollection,
  type PoblacionDepartamento,
  type PoblacionDepartamentosIndex,
} from '@/types/geo'

export const GEO_ENDPOINTS = {
  provincias: `${API_BASE_URL}/geo/provincias`,
  departamentos: `${API_BASE_URL}/geo/departamentos`,
  departamentosIndice: `${API_BASE_URL}/geo/departamentos/indice`,
  poblacionIndex: `${API_BASE_URL}/geo/poblacion/departamentos`,
  poblacionAnio: (anio: number) =>
    `${API_BASE_URL}/geo/poblacion/departamentos/${anio}`,
} as const

export const GEO_SOURCES = {
  provincias: { name: 'ArgentinaDatos' as const, url: GEO_ENDPOINTS.provincias },
  departamentos: {
    name: 'ArgentinaDatos' as const,
    url: GEO_ENDPOINTS.departamentos,
  },
  indice: {
    name: 'ArgentinaDatos' as const,
    url: GEO_ENDPOINTS.departamentosIndice,
  },
  poblacion: {
    name: 'ArgentinaDatos' as const,
    url: GEO_ENDPOINTS.poblacionIndex,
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

export async function fetchGeoProvincias(): Promise<GeoFeatureCollection> {
  const raw = await apiGet<unknown>('/geo/provincias')
  return parseOrThrow(GeoFeatureCollectionSchema, raw, 'geo/provincias')
}

export async function fetchGeoDepartamentos(): Promise<GeoFeatureCollection> {
  const raw = await apiGet<unknown>('/geo/departamentos')
  return parseOrThrow(GeoFeatureCollectionSchema, raw, 'geo/departamentos')
}

export async function fetchDepartamentosIndice(): Promise<DepartamentosIndice> {
  const raw = await apiGet<unknown>('/geo/departamentos/indice')
  return parseOrThrow(DepartamentosIndiceSchema, raw, 'geo/departamentos/indice')
}

export async function fetchPoblacionDepartamentosIndex(): Promise<PoblacionDepartamentosIndex> {
  const raw = await apiGet<unknown>('/geo/poblacion/departamentos')
  return parseOrThrow(
    PoblacionDepartamentosIndexSchema,
    raw,
    'geo/poblacion/departamentos',
  )
}

export async function fetchPoblacionDepartamentos(
  anio: number,
): Promise<PoblacionDepartamento[]> {
  const raw = await apiGet<unknown>(`/geo/poblacion/departamentos/${anio}`)
  const parsed = PoblacionDepartamentoSchema.array().safeParse(raw)
  if (!parsed.success) {
    throw new Error(
      `Invalid geo/poblacion/departamentos/${anio} response: ${parsed.error.message}`,
    )
  }
  return parsed.data
}
