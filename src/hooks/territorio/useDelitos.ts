import { useQueries, useQuery } from '@tanstack/react-query'
import {
  fetchDelitosAnio,
  fetchDelitosDepartamentosIndex,
  fetchDelitosTipos,
} from '@/services/seguridad'
import type { DelitosLevel } from '@/types/seguridad'

const STALE_ANNUAL = 7 * 24 * 60 * 60 * 1000

export function useDelitosTipos() {
  return useQuery({
    queryKey: ['seguridad', 'delitos', 'tipos'],
    queryFn: fetchDelitosTipos,
    staleTime: STALE_ANNUAL,
  })
}

export function useDelitosIndex() {
  return useQuery({
    queryKey: ['seguridad', 'delitos', 'departamentos', 'index'],
    queryFn: fetchDelitosDepartamentosIndex,
    staleTime: STALE_ANNUAL,
  })
}

export function useDelitosAnio(level: DelitosLevel, anio: number | null) {
  return useQuery({
    queryKey: ['seguridad', 'delitos', level, anio],
    queryFn: () => fetchDelitosAnio(level, anio!),
    enabled: anio != null,
    staleTime: STALE_ANNUAL,
    retry: 3,
  })
}

/** Lazy per-year crime payloads used to build a unit time series. */
export function useDelitosYears(
  level: DelitosLevel,
  years: number[],
  enabled: boolean,
) {
  return useQueries({
    queries: years.map((anio) => ({
      queryKey: ['seguridad', 'delitos', level, anio] as const,
      queryFn: () => fetchDelitosAnio(level, anio),
      enabled,
      staleTime: STALE_ANNUAL,
    })),
  })
}
