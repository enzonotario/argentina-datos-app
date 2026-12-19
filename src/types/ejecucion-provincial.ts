import { z } from 'zod'

const NullableNumberSchema = z.number().nullable()

export const EjecucionProvinciaRefSchema = z.object({
  id: z.string(),
  nombre: z.string(),
})

export type EjecucionProvinciaRef = z.infer<typeof EjecucionProvinciaRefSchema>

export const EjecucionIndexSchema = z.object({
  fuente: z.string(),
  actualizado: z.string(),
  anios: z.array(z.number()),
  provincias: z.array(EjecucionProvinciaRefSchema),
})

export type EjecucionIndex = z.infer<typeof EjecucionIndexSchema>

const EjecucionFiscalFieldsSchema = z.object({
  poblacion: NullableNumberSchema,
  ingresosTotales: NullableNumberSchema,
  ingresosCorrientes: NullableNumberSchema,
  ingresosTributarios: NullableNumberSchema,
  ingresosTributariosPropios: NullableNumberSchema,
  coparticipacion: NullableNumberSchema,
  transferenciasCorrientes: NullableNumberSchema,
  gastosTotales: NullableNumberSchema,
  gastosCorrientes: NullableNumberSchema,
  gastoPersonal: NullableNumberSchema,
  gastoCapital: NullableNumberSchema,
  resultadoEconomico: NullableNumberSchema,
  resultadoPrimario: NullableNumberSchema,
  resultadoFinanciero: NullableNumberSchema,
})

export const EjecucionProvinciaYearSchema = EjecucionFiscalFieldsSchema.extend({
  id: z.string(),
  nombre: z.string(),
})

export type EjecucionProvinciaYear = z.infer<typeof EjecucionProvinciaYearSchema>

export const EjecucionYearSchema = z.object({
  anio: z.number(),
  trimestre: z.number(),
  unidad: z.string(),
  cerPromedioAnio: z.number(),
  provincias: z.array(EjecucionProvinciaYearSchema),
})

export type EjecucionYear = z.infer<typeof EjecucionYearSchema>

export const EjecucionSeriePointSchema = EjecucionFiscalFieldsSchema.extend({
  anio: z.number(),
  trimestre: z.number(),
})

export type EjecucionSeriePoint = z.infer<typeof EjecucionSeriePointSchema>

export const EjecucionSerieSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  fuente: z.string(),
  unidad: z.string(),
  serie: z.array(EjecucionSeriePointSchema),
})

export type EjecucionSerie = z.infer<typeof EjecucionSerieSchema>

export const CerPuntoSchema = z.object({
  fecha: z.string(),
  valor: z.number(),
})

export type CerPunto = z.infer<typeof CerPuntoSchema>

export type UnidadCuenta = 'nominal' | 'constante' | 'perCapita'

export type CategoriaFiscal = 'resultado' | 'ingresos' | 'gastos'

export type MedidaFiscal =
  | 'resultadoFinanciero'
  | 'resultadoPrimario'
  | 'resultadoEconomico'
  | 'resultadoFinancieroPct'
  | 'resultadoPrimarioPct'
  | 'resultadoEconomicoPct'
  | 'ingresosTotales'
  | 'ingresosCorrientes'
  | 'ingresosTributariosPropios'
  | 'transferenciasCorrientes'
  | 'gastosTotales'
  | 'gastosCorrientes'
  | 'gastoPersonal'
  | 'gastoCapital'

export type FiscalAmountField = Exclude<
  MedidaFiscal,
  'resultadoFinancieroPct' | 'resultadoPrimarioPct' | 'resultadoEconomicoPct'
>
