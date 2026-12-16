import { useQuery } from '@tanstack/react-query'
import { STALE } from '@/hooks/economia/stale-time'
import { fetchArgCorp } from '@/services/economia'

export function useArgCorp() {
  return useQuery({
    queryKey: ['economia', 'data912', 'arg-corp'],
    queryFn: fetchArgCorp,
    staleTime: STALE.intraday,
  })
}
