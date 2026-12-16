/** Shared HTTP clients. Feature services build on these; never fetch from components. */
export const API_BASE_URL = 'https://api.argentinadatos.com/v1'
export const SERIES_API_URL = 'https://apis.datos.gob.ar/series/api/series/'
export const BCRA_API_URL = 'https://api.bcra.gob.ar/estadisticas/v4.0'
export const GEOREF_API_URL = 'https://apis.datos.gob.ar/georef/api'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { Accept: 'application/json', ...init?.headers },
  })
  if (!response.ok) {
    throw new ApiError(`Request failed (${response.status}): ${url}`, response.status)
  }
  return response.json() as Promise<T>
}

/** ArgentinaDatos API: path relative to /v1, e.g. `/cotizaciones/dolares/oficial`. */
export function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  return fetchJson<T>(`${API_BASE_URL}${path}`, init)
}

export interface SeriesPoint {
  date: string
  value: number | null
}

interface SeriesApiResponse {
  data: Array<[string, ...(number | null)[]]>
  meta: unknown[]
}

/**
 * datos.gob.ar Series de Tiempo API. Returns one array of points per requested id,
 * sorted ascending by date.
 */
export async function seriesGet(
  ids: string[],
  params: Record<string, string> = {},
): Promise<{ series: SeriesPoint[][]; meta: unknown[] }> {
  const search = new URLSearchParams({ ids: ids.join(','), limit: '5000', format: 'json', ...params })
  const res = await fetchJson<SeriesApiResponse>(`${SERIES_API_URL}?${search}`)
  const rows = [...res.data].sort((a, b) => a[0].localeCompare(b[0]))
  const series = ids.map((_, i) => rows.map((row) => ({ date: row[0], value: (row[i + 1] as number | null | undefined) ?? null })))
  return { series, meta: res.meta }
}
