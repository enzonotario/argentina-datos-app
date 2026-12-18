import { useQuery } from '@tanstack/react-query'
import { STALE } from '@/hooks/economia/stale-time'
import { fetchLetras, toLetraRows } from '@/services/economia'

export function useLetras() {
  return useQuery({
    queryKey: ['economia', 'letras'],
    queryFn: fetchLetras,
    staleTime: STALE.intraday,
    select: (data) => ({
      fechaActualizacion: data.fechaActualizacion,
      letras: toLetraRows(data),
    }),
  })
}
