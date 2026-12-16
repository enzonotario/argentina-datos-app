import { useQuery } from '@tanstack/react-query'
import {
  buildRanking,
  fetchProvincias,
  fetchProvinciasConPoblacion,
} from '@/services/territorio'

const STALE_GEOREF = 7 * 24 * 60 * 60 * 1000
const STALE_ANNUAL = 7 * 24 * 60 * 60 * 1000

export function useProvincias() {
  return useQuery({
    queryKey: ['territorio', 'provincias'],
    queryFn: fetchProvincias,
    staleTime: STALE_GEOREF,
  })
}

export function useProvinciasPoblacion() {
  return useQuery({
    queryKey: ['territorio', 'provincias', 'poblacion'],
    queryFn: fetchProvinciasConPoblacion,
    staleTime: STALE_ANNUAL,
  })
}

export function useProvinciasRanking() {
  const query = useProvinciasPoblacion()
  return {
    ...query,
    data: query.data ? buildRanking(query.data) : undefined,
  }
}
