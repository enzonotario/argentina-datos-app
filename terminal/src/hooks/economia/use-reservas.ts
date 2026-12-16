import { useQuery } from '@tanstack/react-query'
import { fetchReservas } from '@/services/economia'
import { STALE } from '@/hooks/economia/stale-time'

export function useReservas() {
  return useQuery({
    queryKey: ['economia', 'reservas'],
    queryFn: fetchReservas,
    staleTime: STALE.daily,
  })
}
