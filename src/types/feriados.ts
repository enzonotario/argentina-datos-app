import { z } from 'zod'

export const FeriadoSchema = z
  .object({
    fecha: z.string(),
    tipo: z.string(),
    nombre: z.string(),
  })
  .passthrough()
export type Feriado = z.infer<typeof FeriadoSchema>

export const FeriadoBancarioSchema = z
  .object({
    fecha: z.string(),
    nombre: z.string(),
  })
  .passthrough()
export type FeriadoBancario = z.infer<typeof FeriadoBancarioSchema>
