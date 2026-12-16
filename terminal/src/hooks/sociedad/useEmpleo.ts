import { useQuery } from '@tanstack/react-query'
import { fetchEmpleo } from '@/services/sociedad'
import { STALE_QUARTERLY } from '@/hooks/sociedad/stale'

export function useEmpleo() {
  return useQuery({
    queryKey: ['sociedad', 'empleo'],
    queryFn: fetchEmpleo,
    staleTime: STALE_QUARTERLY,
  })
}
