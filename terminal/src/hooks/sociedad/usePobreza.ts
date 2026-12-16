import { useQuery } from '@tanstack/react-query'
import {
  fetchLineaIndigencia,
  fetchLineaPobreza,
  fetchPobrezaHogares,
  fetchPobrezaPersonas,
} from '@/services/sociedad'
import { STALE_MONTHLY, STALE_SEMIANNUAL } from '@/hooks/sociedad/stale'

export function usePobreza(scope: 'personas' | 'hogares' = 'personas') {
  return useQuery({
    queryKey: ['sociedad', 'pobreza', scope],
    queryFn: () => (scope === 'personas' ? fetchPobrezaPersonas() : fetchPobrezaHogares()),
    staleTime: STALE_SEMIANNUAL,
  })
}

export function useLineaPobreza() {
  return useQuery({
    queryKey: ['sociedad', 'linea-pobreza'],
    queryFn: fetchLineaPobreza,
    staleTime: STALE_MONTHLY,
  })
}

export function useLineaIndigencia() {
  return useQuery({
    queryKey: ['sociedad', 'linea-indigencia'],
    queryFn: fetchLineaIndigencia,
    staleTime: STALE_MONTHLY,
  })
}
