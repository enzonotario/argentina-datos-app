import { useQueries, useQuery } from '@tanstack/react-query'
import {
  fetchPresupuestoProvinciaSerie,
  fetchPresupuestoProvinciasAnio,
  fetchPresupuestoProvinciasIndex,
} from '@/services/presupuesto'

const STALE_ANNUAL = 7 * 24 * 60 * 60 * 1000

export function usePresupuestoProvinciasIndex() {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'provincias', 'index'],
    queryFn: fetchPresupuestoProvinciasIndex,
    staleTime: STALE_ANNUAL,
  })
}

export function usePresupuestoProvinciasAnio(anio: number | null) {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'provincias', anio],
    queryFn: () => fetchPresupuestoProvinciasAnio(anio!),
    enabled: anio != null,
    staleTime: STALE_ANNUAL,
    retry: 3,
  })
}

export function usePresupuestoProvinciasYears(anios: number[]) {
  return useQueries({
    queries: anios.map((anio) => ({
      queryKey: ['finanzas', 'presupuesto', 'provincias', anio],
      queryFn: () => fetchPresupuestoProvinciasAnio(anio),
      staleTime: STALE_ANNUAL,
      retry: 2,
    })),
  })
}

/** Lazy per-province spending series. Fetched only when a province is selected. */
export function usePresupuestoProvinciaSerie(id: string | null) {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'provincias', 'series', id],
    queryFn: () => fetchPresupuestoProvinciaSerie(id!),
    enabled: id != null,
    staleTime: STALE_ANNUAL,
    retry: 1,
  })
}
