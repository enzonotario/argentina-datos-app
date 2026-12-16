import { z } from 'zod'

export const GeorefCentroideSchema = z.object({
  lat: z.number(),
  lon: z.number(),
})

export const GeorefProvinciaSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  centroide: GeorefCentroideSchema,
})

export const GeorefProvinciasResponseSchema = z.object({
  cantidad: z.number(),
  provincias: z.array(GeorefProvinciaSchema),
})

export type GeorefProvincia = z.infer<typeof GeorefProvinciaSchema>

export interface ProvinciaPoblacion {
  id: string
  nombre: string
  centroide: { lat: number; lon: number }
  poblacion: number | null
  poblacionFecha: string | null
  seriesId: string | null
}

export interface ProvinciaRankingRow extends ProvinciaPoblacion {
  share: number | null
}
