import { useQuery } from '@tanstack/react-query'
import {
  fetchDelitosAnio,
  fetchDelitosDepartamentosIndex,
  fetchDelitosSerie,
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

/** Lazy per-unit crime series. Fetched only when a unit is selected. */
export function useDelitosSerie(
  level: DelitosLevel,
  id: string | null,
) {
  return useQuery({
    queryKey: ['seguridad', 'delitos', 'series', level, id],
    queryFn: () => fetchDelitosSerie(level, id!),
    enabled: id != null,
    staleTime: STALE_ANNUAL,
    retry: 1,
  })
}
