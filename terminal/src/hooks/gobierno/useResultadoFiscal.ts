import { useQuery } from '@tanstack/react-query'
import {
  fetchResultadoFiscal,
  GOBIERNO_SOURCES,
  latestPoint,
  rolling12m,
} from '@/services/gobierno'

/** Monthly fiscal series — cache ~1 day (IMIG publishes monthly). */
const STALE_DAY = 24 * 60 * 60 * 1000

export function useResultadoFiscal() {
  return useQuery({
    queryKey: ['gobierno', 'fiscal', 'resultado'],
    queryFn: async () => {
      const fiscal = await fetchResultadoFiscal()
      const lastPrimario = latestPoint(fiscal.primario.points)
      const lastFinanciero = latestPoint(fiscal.financiero.points)
      return {
        ...fiscal,
        rollingPrimario12m: rolling12m(fiscal.primario.points),
        lastPrimario,
        lastFinanciero,
        source: GOBIERNO_SOURCES.fiscal,
        updatedAt: lastPrimario?.date ?? lastFinanciero?.date,
      }
    },
    staleTime: STALE_DAY,
  })
}
