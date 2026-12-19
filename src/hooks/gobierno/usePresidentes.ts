import { useQuery } from '@tanstack/react-query'
import {
  fetchEventosPresidenciales,
  fetchPresidentes,
  GOBIERNO_SOURCES,
} from '@/services/gobierno'

const STALE_WEEK = 7 * 24 * 60 * 60 * 1000

export function usePresidentes() {
  return useQuery({
    queryKey: ['gobierno', 'presidentes'],
    queryFn: async () => {
      const list = await fetchPresidentes()
      const actual = [...list].reverse().find((p) => p.fin == null) ?? list.at(-1) ?? null
      return {
        list,
        actual,
        source: GOBIERNO_SOURCES.presidentes,
        updatedAt: actual?.inicio,
      }
    },
    staleTime: STALE_WEEK,
  })
}

export function useEventosPresidenciales() {
  return useQuery({
    queryKey: ['gobierno', 'eventos-presidenciales'],
    queryFn: async () => {
      const eventos = await fetchEventosPresidenciales()
      return {
        eventos: [...eventos].sort((a, b) => b.fecha.localeCompare(a.fecha)),
        source: GOBIERNO_SOURCES.eventosPresidenciales,
        updatedAt: eventos.map((e) => e.fecha).sort().at(-1),
      }
    },
    staleTime: STALE_WEEK,
  })
}
