import { useQuery } from '@tanstack/react-query'
import { fetchDesempleo } from '@/services/sociedad'
import { STALE_QUARTERLY } from '@/hooks/sociedad/stale'

export function useDesempleo() {
  return useQuery({
    queryKey: ['sociedad', 'desempleo'],
    queryFn: fetchDesempleo,
    staleTime: STALE_QUARTERLY,
  })
}
