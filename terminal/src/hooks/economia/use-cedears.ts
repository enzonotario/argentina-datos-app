import { useQuery } from '@tanstack/react-query'
import { STALE } from '@/hooks/economia/stale-time'
import { fetchArgCedears } from '@/services/economia'

export function useArgCedears() {
  return useQuery({
    queryKey: ['economia', 'data912', 'arg-cedears'],
    queryFn: fetchArgCedears,
    staleTime: STALE.intraday,
  })
}
