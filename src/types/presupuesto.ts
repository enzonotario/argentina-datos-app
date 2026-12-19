import { z } from 'zod'

const NullableNumberSchema = z.number().nullable()

export const PresupuestoEjecucionPuntoSchema = z.object({
  anio: z.number(),
  creditoPresupuestado: z.number(),
  creditoVigente: z.number(),
  creditoDevengado: z.number(),
  creditoPagado: z.number(),
  recursosPercibidos: z.number(),
  pib: NullableNumberSchema,
  devengadoPctPib: NullableNumberSchema,
  cerPromedioAnio: z.number(),
  parcial: z.boolean(),
  fuenteDevengado: z.string().optional(),
  corte: z.string().optional(),
})

export type PresupuestoEjecucionPunto = z.infer<typeof PresupuestoEjecucionPuntoSchema>

export const PresupuestoEjecucionSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  unidad: z.string(),
  nota: z.string().optional(),
  serie: z.array(PresupuestoEjecucionPuntoSchema),
})

export type PresupuestoEjecucion = z.infer<typeof PresupuestoEjecucionSchema>

export const PresupuestoFuncionSchema = z.object({
  id: z.number(),
  nombre: z.string(),
  devengado: z.number(),
})

export type PresupuestoFuncion = z.infer<typeof PresupuestoFuncionSchema>

export const PresupuestoFinalidadItemSchema = z.object({
  id: z.number(),
  nombre: z.string(),
  devengado: z.number(),
  funciones: z.array(PresupuestoFuncionSchema),
})

export type PresupuestoFinalidadItem = z.infer<typeof PresupuestoFinalidadItemSchema>

export const PresupuestoFinalidadAnioSchema = z.object({
  anio: z.number(),
  parcial: z.boolean(),
  corte: z.string().optional(),
  finalidades: z.array(PresupuestoFinalidadItemSchema),
})

export type PresupuestoFinalidadAnio = z.infer<typeof PresupuestoFinalidadAnioSchema>

export const PresupuestoFinalidadSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  unidad: z.string(),
  serie: z.array(PresupuestoFinalidadAnioSchema),
})

export type PresupuestoFinalidad = z.infer<typeof PresupuestoFinalidadSchema>

export const PresupuestoJurisdiccionRefSchema = z.object({
  id: z.string(),
  nombre: z.string(),
})

export type PresupuestoJurisdiccionRef = z.infer<typeof PresupuestoJurisdiccionRefSchema>

export const PresupuestoProvinciasIndexSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  unidad: z.string(),
  anios: z.array(z.number()),
  provincias: z.array(PresupuestoJurisdiccionRefSchema),
  otros: z.array(PresupuestoJurisdiccionRefSchema),
  nota: z.string(),
})

export type PresupuestoProvinciasIndex = z.infer<typeof PresupuestoProvinciasIndexSchema>

export const PresupuestoProvinciaYearRowSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  presupuestado: z.number(),
  vigente: z.number(),
  devengado: z.number(),
  pagado: z.number(),
  poblacion: NullableNumberSchema,
})

export type PresupuestoProvinciaYearRow = z.infer<
  typeof PresupuestoProvinciaYearRowSchema
>

export const PresupuestoOtroYearRowSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  presupuestado: z.number(),
  vigente: z.number(),
  devengado: z.number(),
  pagado: z.number(),
})

export type PresupuestoOtroYearRow = z.infer<typeof PresupuestoOtroYearRowSchema>

export const PresupuestoProvinciasTotalesSchema = z.object({
  presupuestado: z.number(),
  vigente: z.number(),
  comprometido: z.number().optional(),
  devengado: z.number(),
  pagado: z.number(),
})

export type PresupuestoProvinciasTotales = z.infer<
  typeof PresupuestoProvinciasTotalesSchema
>

export const PresupuestoProvinciasYearSchema = z.object({
  anio: z.number(),
  parcial: z.boolean(),
  unidad: z.string(),
  cerPromedioAnio: z.number(),
  nota: z.string(),
  provincias: z.array(PresupuestoProvinciaYearRowSchema),
  otros: z.array(PresupuestoOtroYearRowSchema),
  totales: PresupuestoProvinciasTotalesSchema,
  corte: z.string().optional(),
})

export type PresupuestoProvinciasYear = z.infer<typeof PresupuestoProvinciasYearSchema>

export const PresupuestoProvinciaSeriePuntoSchema = z.object({
  anio: z.number(),
  parcial: z.boolean(),
  poblacion: NullableNumberSchema,
  presupuestado: z.number(),
  vigente: z.number(),
  devengado: z.number(),
  pagado: z.number(),
  cerPromedioAnio: z.number(),
  corte: z.string().optional(),
})

export type PresupuestoProvinciaSeriePunto = z.infer<
  typeof PresupuestoProvinciaSeriePuntoSchema
>

export const PresupuestoProvinciaSerieSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  fuente: z.string(),
  unidad: z.string(),
  nota: z.string().optional(),
  serie: z.array(PresupuestoProvinciaSeriePuntoSchema),
})

export type PresupuestoProvinciaSerie = z.infer<typeof PresupuestoProvinciaSerieSchema>

export type UnidadPresupuesto = 'nominal' | 'constante' | 'perCapita'

export type MedidaGastoNacional =
  'devengado' | 'vigente' | 'presupuestado' | 'ejecucionPct'

export type UnidadFinalidad = 'share' | 'constante' | 'pib'
