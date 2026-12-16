import { useQuery } from '@tanstack/react-query'
import { fetchActividad } from '@/services/sociedad'
import { STALE_QUARTERLY } from '@/hooks/sociedad/stale'

export function useActividad() {
  return useQuery({
    queryKey: ['sociedad', 'actividad'],
    queryFn: fetchActividad,
    staleTime: STALE_QUARTERLY,
  })
}
