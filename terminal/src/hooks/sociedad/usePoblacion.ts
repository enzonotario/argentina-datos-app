import { useQuery } from '@tanstack/react-query'
import { fetchPoblacion } from '@/services/sociedad'
import { STALE_ANNUAL, STALE_QUARTERLY } from '@/hooks/sociedad/stale'

export function usePoblacion(mode: 'anual' | 'trimestral' = 'anual') {
  return useQuery({
    queryKey: ['sociedad', 'poblacion', mode],
    queryFn: () => fetchPoblacion(mode),
    staleTime: mode === 'anual' ? STALE_ANNUAL : STALE_QUARTERLY,
  })
}
