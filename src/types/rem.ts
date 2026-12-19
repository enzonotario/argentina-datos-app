import { z } from 'zod'

const nullableNumber = z.number().nullable().optional()
const nullableString = z.string().nullable().optional()

export const RemFilaSchema = z
  .object({
    informe: z.string(),
    fecha: nullableString,
    muestra: z.string(),
    indicador: z.string(),
    periodo: z.string(),
    periodoTipo: z.string(),
    periodoDesde: nullableString,
    periodoHasta: nullableString,
    unidad: nullableString,
    mediana: nullableNumber,
    promedio: nullableNumber,
    desvio: nullableNumber,
    maximo: nullableNumber,
    minimo: nullableNumber,
    percentil90: nullableNumber,
    percentil75: nullableNumber,
    percentil25: nullableNumber,
    percentil10: nullableNumber,
    participantes: nullableNumber,
    fuente: nullableString,
  })
  .passthrough()
export type RemFila = z.infer<typeof RemFilaSchema>

export const RemCatalogSchema = z.array(z.string())
