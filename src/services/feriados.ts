import { z } from 'zod'
import { API_BASE_URL, apiGet } from '@/services/api'
import {
  FeriadoBancarioSchema,
  FeriadoSchema,
  type Feriado,
  type FeriadoBancario,
} from '@/types/feriados'

export const FERIADOS_ENDPOINTS = {
  feriados: (year: number) => `${API_BASE_URL}/feriados/${year}`,
  bancarios: (year: number) => `${API_BASE_URL}/feriados-bancarios/${year}`,
} as const

export const FERIADOS_SOURCES = {
  feriados: {
    name: 'ArgentinaDatos' as const,
    url: (year: number) => FERIADOS_ENDPOINTS.feriados(year),
  },
  bancarios: {
    name: 'ArgentinaDatos' as const,
    url: (year: number) => FERIADOS_ENDPOINTS.bancarios(year),
  },
} as const

function parseArray<T>(schema: z.ZodType<T>, data: unknown, label: string): T[] {
  const parsed = z.array(schema).safeParse(data)
  if (!parsed.success) {
    throw new Error(`Invalid ${label} response: ${parsed.error.message}`)
  }
  return parsed.data
}

export async function fetchFeriados(year: number): Promise<Feriado[]> {
  const raw = await apiGet<unknown>(`/feriados/${year}`)
  return parseArray(FeriadoSchema, raw, `feriados/${year}`).sort((a, b) =>
    a.fecha.localeCompare(b.fecha),
  )
}

export async function fetchFeriadosBancarios(year: number): Promise<FeriadoBancario[]> {
  const raw = await apiGet<unknown>(`/feriados-bancarios/${year}`)
  return parseArray(FeriadoBancarioSchema, raw, `feriados-bancarios/${year}`).sort(
    (a, b) => a.fecha.localeCompare(b.fecha),
  )
}
