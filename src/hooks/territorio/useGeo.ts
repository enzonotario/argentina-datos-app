import { useQuery } from '@tanstack/react-query'
import {
  fetchDepartamentosIndice,
  fetchGeoDepartamentos,
  fetchGeoProvincias,
  fetchPoblacionDepartamentos,
} from '@/services/geo'
export type GeoMapLevel = 'provincias' | 'departamentos'

/** Geometry rarely changes; keep it cached for a week. */
export const STALE_GEO_GEOMETRY = 7 * 24 * 60 * 60 * 1000
const GC_GEO_GEOMETRY = 14 * 24 * 60 * 60 * 1000

export function useGeoMap(level: GeoMapLevel) {
  return useQuery({
    queryKey: ['geo', 'map', level],
    queryFn: level === 'provincias' ? fetchGeoProvincias : fetchGeoDepartamentos,
    staleTime: STALE_GEO_GEOMETRY,
    gcTime: GC_GEO_GEOMETRY,
  })
}

export function useDepartamentosIndice() {
  return useQuery({
    queryKey: ['geo', 'departamentos', 'indice'],
    queryFn: fetchDepartamentosIndice,
    staleTime: STALE_GEO_GEOMETRY,
    gcTime: GC_GEO_GEOMETRY,
  })
}

export function usePoblacionDepartamentos(anio: number | null) {
  return useQuery({
    queryKey: ['geo', 'poblacion', 'departamentos', anio],
    queryFn: () => fetchPoblacionDepartamentos(anio!),
    enabled: anio != null,
    staleTime: STALE_GEO_GEOMETRY,
  })
}
