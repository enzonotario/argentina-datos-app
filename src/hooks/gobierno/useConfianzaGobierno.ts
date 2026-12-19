import { useQuery } from '@tanstack/react-query'
import {
  fetchConfianzaGobierno,
  fetchConfianzaGobiernoUltimo,
  GOBIERNO_SOURCES,
} from '@/services/gobierno'

const STALE_MONTH = 12 * 60 * 60 * 1000

export function useConfianzaGobierno() {
  return useQuery({
    queryKey: ['gobierno', 'confianza-gobierno'],
    queryFn: async () => {
      const series = await fetchConfianzaGobierno()
      return {
        series,
        source: GOBIERNO_SOURCES.confianzaGobierno,
        updatedAt: series.at(-1)?.fecha,
      }
    },
    staleTime: STALE_MONTH,
  })
}

export function useConfianzaGobiernoUltimo() {
  return useQuery({
    queryKey: ['gobierno', 'confianza-gobierno', 'ultimo'],
    queryFn: async () => {
      const ultimo = await fetchConfianzaGobiernoUltimo()
      return {
        ultimo,
        source: GOBIERNO_SOURCES.confianzaGobiernoUltimo,
        updatedAt: ultimo.fecha,
      }
    },
    staleTime: STALE_MONTH,
  })
}
