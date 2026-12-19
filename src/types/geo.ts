import { z } from 'zod'

/** Properties shared by province and department GeoJSON features. */
export const GeoFeaturePropertiesSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
    provinciaId: z.string(),
    provinciaNombre: z.string(),
  })
  .passthrough()

export type GeoFeatureProperties = z.infer<typeof GeoFeaturePropertiesSchema>

const GeoJsonGeometrySchema = z
  .object({
    type: z.string(),
    coordinates: z.unknown(),
  })
  .passthrough()

export const GeoFeatureSchema = z
  .object({
    type: z.literal('Feature'),
    properties: GeoFeaturePropertiesSchema,
    geometry: GeoJsonGeometrySchema,
    id: z.union([z.string(), z.number()]).optional(),
  })
  .passthrough()

export type GeoFeature = z.infer<typeof GeoFeatureSchema>

export const GeoFeatureCollectionSchema = z
  .object({
    type: z.literal('FeatureCollection'),
    features: z.array(GeoFeatureSchema),
  })
  .passthrough()

export type GeoFeatureCollection = z.infer<typeof GeoFeatureCollectionSchema>

export const DepartamentoIndiceRowSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  provinciaId: z.string(),
  provinciaNombre: z.string(),
})

export type DepartamentoIndiceRow = z.infer<typeof DepartamentoIndiceRowSchema>

export const DepartamentosIndiceSchema = z.object({
  actualizado: z.string(),
  fuente: z.string(),
  licencia: z.string().optional(),
  departamentos: z.array(DepartamentoIndiceRowSchema),
})

export type DepartamentosIndice = z.infer<typeof DepartamentosIndiceSchema>

export const PoblacionDepartamentoSchema = z.object({
  id: z.string(),
  anio: z.number(),
  poblacion: z.number(),
})

export type PoblacionDepartamento = z.infer<typeof PoblacionDepartamentoSchema>

export const PoblacionDepartamentosIndexSchema = z.object({
  unidad: z.string().optional(),
  fuente: z.string().optional(),
  licencia: z.string().optional(),
  anios: z.array(z.number()).optional(),
})

export type PoblacionDepartamentosIndex = z.infer<
  typeof PoblacionDepartamentosIndexSchema
>
