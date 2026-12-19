import { z } from 'zod'

export const DelitoTipoSchema = z.object({
  id: z.string(),
  nombre: z.string(),
})

export type DelitoTipo = z.infer<typeof DelitoTipoSchema>

export const DelitosIndexSchema = z.object({
  fuente: z.string(),
  licencia: z.string().optional(),
  actualizado: z.string(),
  anios: z.array(z.number()),
  ultimoAnio: z.number(),
})

export type DelitosIndex = z.infer<typeof DelitosIndexSchema>

const NullableRateSchema = z.number().nullable()

export const DelitoCountRateSchema = z.object({
  hechos: z.number(),
  /** New field; optional so older year payloads still parse. */
  victimas: z.number().optional(),
  tasa: NullableRateSchema,
})

export type DelitoCountRate = z.infer<typeof DelitoCountRateSchema>

export const DelitoTotalSchema = z.object({
  hechos: z.number(),
  victimas: z.number(),
  tasa: NullableRateSchema,
})

export type DelitoTotal = z.infer<typeof DelitoTotalSchema>

export const DelitoUnidadSchema = z.object({
  id: z.string(),
  total: DelitoTotalSchema,
  tipos: z.record(z.string(), DelitoCountRateSchema),
})

export type DelitoUnidad = z.infer<typeof DelitoUnidadSchema>

export const DelitosResidualSchema = z.object({
  hechos: z.number(),
  victimas: z.number(),
  nota: z.string().optional(),
})

export type DelitosResidual = z.infer<typeof DelitosResidualSchema>

export const DelitosTotalesSchema = z.object({
  hechos: z.number(),
  victimas: z.number(),
  criterio: z.string().optional(),
})

export type DelitosTotales = z.infer<typeof DelitosTotalesSchema>

const DelitosYearBaseSchema = z.object({
  anio: z.number(),
  fuente: z.string(),
  licencia: z.string().optional(),
  actualizado: z.string(),
  poblacionAnio: z.number().optional(),
  tasaBase: z.number().optional(),
  residual: DelitosResidualSchema,
  totales: DelitosTotalesSchema.optional(),
})

export const DelitosDepartamentosYearSchema = DelitosYearBaseSchema.extend({
  departamentos: z.array(DelitoUnidadSchema),
})

export type DelitosDepartamentosYear = z.infer<
  typeof DelitosDepartamentosYearSchema
>

export const DelitosProvinciasYearSchema = DelitosYearBaseSchema.extend({
  provincias: z.array(DelitoUnidadSchema),
})

export type DelitosProvinciasYear = z.infer<typeof DelitosProvinciasYearSchema>

export type DelitosLevel = 'departamentos' | 'provincias'

/** Normalized year payload used by the crime map regardless of geographic level. */
export interface DelitosYear {
  anio: number
  fuente: string
  licencia?: string
  actualizado: string
  poblacionAnio?: number
  tasaBase?: number
  residual: DelitosResidual
  totales?: DelitosTotales
  unidades: DelitoUnidad[]
}

export type DelitoMetrica = 'hechos' | 'tasa' | 'victimas'

/** Catalog sentinel for every crime type. */
export const DELITO_TIPO_TODOS = 'todos'

/** Default crime type for the unit evolution chart. */
export const DELITO_TIPO_HOMICIDIOS = '1'

const DelitoSerieCountRateSchema = z.object({
  hechos: z.number(),
  victimas: z.number().optional(),
  tasa: NullableRateSchema,
})

export const DelitoSeriePointSchema = z.object({
  anio: z.number(),
  poblacionAnio: z.number().optional(),
  total: z.object({
    hechos: z.number(),
    victimas: z.number(),
    tasa: NullableRateSchema,
  }),
  tipos: z.record(z.string(), DelitoSerieCountRateSchema),
})

export type DelitoSeriePoint = z.infer<typeof DelitoSeriePointSchema>

export const DelitoSerieSchema = z.object({
  id: z.string(),
  fuente: z.string(),
  licencia: z.string().optional(),
  actualizado: z.string(),
  tasaBase: z.number().optional(),
  serie: z.array(DelitoSeriePointSchema),
})

export type DelitoSerie = z.infer<typeof DelitoSerieSchema>
