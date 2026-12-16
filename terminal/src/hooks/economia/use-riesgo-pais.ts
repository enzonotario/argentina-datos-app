import { useQuery } from '@tanstack/react-query'
import { fetchRiesgoPais, fetchRiesgoPaisActual } from '@/services/economia'
import { STALE } from '@/hooks/economia/stale-time'

export function useRiesgoPais() {
  return useQuery({
    queryKey: ['economia', 'riesgo-pais', 'history'],
    queryFn: fetchRiesgoPais,
    staleTime: STALE.daily,
  })
}

export function useRiesgoPaisActual() {
  return useQuery({
    queryKey: ['economia', 'riesgo-pais', 'actual'],
    queryFn: fetchRiesgoPaisActual,
    staleTime: STALE.intraday,
  })
}
