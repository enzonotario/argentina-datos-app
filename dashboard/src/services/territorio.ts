import { GEOREF_API_URL, fetchJson, seriesGet } from '@/services/api'
import {
  GeorefProvinciasResponseSchema,
  type GeorefProvincia,
  type ProvinciaPoblacion,
  type ProvinciaRankingRow,
} from '@/types/territorio'

/**
 * Province GeoJSON for choropleth maps.
 * Source: https://infra.datos.gob.ar/georef/provincias.geojson (IGN / Georef AR)
 * License: datos públicos del Estado argentino (Georef).
 * Geometry simplified (coordinate decimation) for bundle size; properties trimmed to id/nombre/iso_id.
 * Runtime fetch of the official URL lacks CORS for SPA origins, so a simplified copy is committed.
 */
export const PROVINCIAS_GEOJSON_SOURCE =
  'https://infra.datos.gob.ar/georef/provincias.geojson'

/** Series IDs: población provincial (Ministerio de Obras Públicas / Series API), última obs. ~2022. */
export const PROVINCIA_POBLACION_SERIES: Record<string, string> = {
  '02': 'obras_07_03_02', // CABA
  '06': 'obras_07_03_03', // Buenos Aires
  '10': 'obras_07_03_04', // Catamarca
  '14': 'obras_07_03_05', // Córdoba
  '18': 'obras_07_03_06', // Corrientes
  '22': 'obras_07_03_07', // Chaco
  '26': 'obras_07_03_08', // Chubut
  '30': 'obras_07_03_09', // Entre Ríos
  '34': 'obras_07_03_10', // Formosa
  '38': 'obras_07_03_11', // Jujuy
  '42': 'obras_07_03_12', // La Pampa
  '46': 'obras_07_03_13', // La Rioja
  '50': 'obras_07_03_14', // Mendoza
  '54': 'obras_07_03_15', // Misiones
  '58': 'obras_07_03_16', // Neuquén
  '62': 'obras_07_03_17', // Río Negro
  '66': 'obras_07_03_18', // Salta
  '70': 'obras_07_03_19', // San Juan
  '74': 'obras_07_03_20', // San Luis
  '78': 'obras_07_03_21', // Santa Cruz
  '82': 'obras_07_03_22', // Santa Fe
  '86': 'obras_07_03_23', // Santiago del Estero
  '90': 'obras_07_03_24', // Tucumán
  '94': 'obras_07_03_25', // Tierra del Fuego
}

export async function fetchProvincias(): Promise<GeorefProvincia[]> {
  const raw = await fetchJson<unknown>(
    `${GEOREF_API_URL}/provincias?campos=id,nombre,centroide&max=30`,
  )
  const parsed = GeorefProvinciasResponseSchema.parse(raw)
  return parsed.provincias.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

/**
 * Georef provinces joined with latest provincial population from Series API.
 * Values are annual estimates last published ~2022 (not live Censo 2022 API).
 */
export async function fetchProvinciasConPoblacion(): Promise<ProvinciaPoblacion[]> {
  const provincias = await fetchProvincias()
  const entries = Object.entries(PROVINCIA_POBLACION_SERIES)
  const ids = entries.map(([, seriesId]) => seriesId)

  const { series } = await seriesGet(ids, { limit: '20' })
  const byProvId = new Map<string, { value: number | null; date: string | null }>()

  entries.forEach(([provId], index) => {
    const points = series[index] ?? []
    let value: number | null = null
    let date: string | null = null
    for (let i = points.length - 1; i >= 0; i--) {
      const p = points[i]!
      if (p.value != null && Number.isFinite(p.value)) {
        value = p.value
        date = p.date
        break
      }
    }
    byProvId.set(provId, { value, date })
  })

  return provincias.map((p) => {
    const pop = byProvId.get(p.id)
    return {
      id: p.id,
      nombre: p.nombre,
      centroide: p.centroide,
      poblacion: pop?.value ?? null,
      poblacionFecha: pop?.date ?? null,
      seriesId: PROVINCIA_POBLACION_SERIES[p.id] ?? null,
    }
  })
}

export function buildRanking(rows: ProvinciaPoblacion[]): ProvinciaRankingRow[] {
  const total = rows.reduce((acc, r) => acc + (r.poblacion ?? 0), 0)
  return rows
    .map((r) => ({
      ...r,
      share: r.poblacion != null && total > 0 ? r.poblacion / total : null,
    }))
    .sort((a, b) => (b.poblacion ?? -1) - (a.poblacion ?? -1))
}

export function provinciaSeriesApiUrl(seriesId: string): string {
  return `https://apis.datos.gob.ar/series/api/series/?ids=${encodeURIComponent(seriesId)}&sort=desc`
}

export type { GeorefProvincia, ProvinciaPoblacion, ProvinciaRankingRow }
