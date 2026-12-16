import { useQuery } from '@tanstack/react-query'
import {
  fetchInflacionInteranual,
  fetchInflacionMensual,
} from '@/services/economia'
import { STALE } from '@/hooks/economia/stale-time'

export function useInflacionMensual() {
  return useQuery({
    queryKey: ['economia', 'inflacion', 'mensual'],
    queryFn: fetchInflacionMensual,
    staleTime: STALE.monthly,
  })
}

export function useInflacionInteranual() {
  return useQuery({
    queryKey: ['economia', 'inflacion', 'interanual'],
    queryFn: fetchInflacionInteranual,
    staleTime: STALE.monthly,
  })
}
