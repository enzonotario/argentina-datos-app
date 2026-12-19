import { useQueries, useQuery } from '@tanstack/react-query'
import {
  fetchCer,
  fetchEjecucionAnio,
  fetchEjecucionIndex,
  fetchEjecucionSerie,
} from '@/services/ejecucion-provincial'

const STALE_ANNUAL = 7 * 24 * 60 * 60 * 1000
const STALE_DAILY = 15 * 60 * 1000

export function useEjecucionIndex() {
  return useQuery({
    queryKey: ['finanzas', 'provincias', 'ejecucion', 'index'],
    queryFn: fetchEjecucionIndex,
    staleTime: STALE_ANNUAL,
  })
}

export function useEjecucionAnio(anio: number | null) {
  return useQuery({
    queryKey: ['finanzas', 'provincias', 'ejecucion', anio],
    queryFn: () => fetchEjecucionAnio(anio!),
    enabled: anio != null,
    staleTime: STALE_ANNUAL,
    retry: 3,
  })
}

export function useEjecucionYears(anios: number[]) {
  return useQueries({
    queries: anios.map((anio) => ({
      queryKey: ['finanzas', 'provincias', 'ejecucion', anio],
      queryFn: () => fetchEjecucionAnio(anio),
      staleTime: STALE_ANNUAL,
      retry: 2,
    })),
  })
}

/** Lazy per-province fiscal series. Fetched only when a province is selected. */
export function useEjecucionSerie(id: string | null) {
  return useQuery({
    queryKey: ['finanzas', 'provincias', 'ejecucion', 'series', id],
    queryFn: () => fetchEjecucionSerie(id!),
    enabled: id != null,
    staleTime: STALE_ANNUAL,
    retry: 1,
  })
}

export function useCerIndex() {
  return useQuery({
    queryKey: ['finanzas', 'indices', 'cer'],
    queryFn: fetchCer,
    staleTime: STALE_DAILY,
  })
}
