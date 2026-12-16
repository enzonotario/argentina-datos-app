import { useQuery } from '@tanstack/react-query'
import { fetchBonosCer } from '@/services/economia'
import { STALE } from '@/hooks/economia/stale-time'

export function useBonosCer() {
  return useQuery({
    queryKey: ['economia', 'bonos-cer'],
    queryFn: fetchBonosCer,
    staleTime: STALE.intraday,
  })
}
