import { useQuery } from '@tanstack/react-query'
import { fetchComparaPixQuotes } from '@/services/comparapix'
import { LIVE_REFETCH_INTERVAL, STALE } from '@/hooks/economia/stale-time'

export function useComparaPixQuotes() {
  return useQuery({
    queryKey: ['economia', 'comparapix', 'quotes'],
    queryFn: fetchComparaPixQuotes,
    staleTime: STALE.live,
    refetchInterval: LIVE_REFETCH_INTERVAL,
  })
}
