import { useQuery } from '@tanstack/react-query'
import { fetchEmae, fetchEmaeOriginal } from '@/services/economia'
import { STALE } from '@/hooks/economia/stale-time'

/** EMAE desestacionalizado — level / trend charts. */
export function useEmae() {
  return useQuery({
    queryKey: ['economia', 'emae'],
    queryFn: fetchEmae,
    staleTime: STALE.monthly,
  })
}

/** EMAE serie original — YoY from non seasonally adjusted index. */
export function useEmaeOriginal() {
  return useQuery({
    queryKey: ['economia', 'emae-original'],
    queryFn: fetchEmaeOriginal,
    staleTime: STALE.monthly,
  })
}
