import { z } from 'zod'

export const SeriesPointSchema = z.object({
  date: z.string(),
  value: z.number().nullable(),
})

export type SeriesPoint = z.infer<typeof SeriesPointSchema>

export const SeriesMetaSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  unit: z.string(),
  frequency: z.string(),
  agency: z.string(),
  sourceUrl: z.string().url(),
  apiUrl: z.string().url(),
  /** Series values are fractions (0.079 = 7.9%) when true. */
  asRatio: z.boolean().default(false),
})

export type SeriesMeta = z.infer<typeof SeriesMetaSchema>

export interface SeriesBundle {
  meta: SeriesMeta
  points: SeriesPoint[]
}

export interface SeriesStats {
  last: number | null
  lastDate: string | null
  previous: number | null
  previousDate: string | null
  delta: number | null
  deltaPct: number | null
  min: number | null
  max: number | null
  count: number
}

export interface SociedadKpis {
  desempleo: SeriesBundle | null
  actividad: SeriesBundle | null
  empleo: SeriesBundle | null
  pobrezaPersonas: SeriesBundle | null
  pobrezaHogares: SeriesBundle | null
  poblacion: SeriesBundle | null
  salarios: SeriesBundle | null
  ripte: SeriesBundle | null
  salarioReal: SeriesBundle | null
  lineaPobreza: SeriesBundle | null
  lineaIndigencia: SeriesBundle | null
}
