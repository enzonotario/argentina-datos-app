import { useQuery } from '@tanstack/react-query'
import {
  composeBloquesFromMembers,
  fetchDiputados,
  filterActiveDiputados,
  GOBIERNO_SOURCES,
} from '@/services/gobierno'

const STALE_HOURS = 6 * 60 * 60 * 1000

export function useDiputadosList(options?: { activeOnly?: boolean }) {
  const activeOnly = options?.activeOnly ?? true
  return useQuery({
    queryKey: ['gobierno', 'diputados', { activeOnly }],
    queryFn: async () => {
      const all = await fetchDiputados()
      return activeOnly ? filterActiveDiputados(all) : all
    },
    staleTime: STALE_HOURS,
  })
}

/** Composition by bloque for active deputies (derived; no /diputados/bloques endpoint). */
export function useDiputadosBloques() {
  return useQuery({
    queryKey: ['gobierno', 'diputados', 'bloques'],
    queryFn: async () => {
      const all = await fetchDiputados()
      const active = filterActiveDiputados(all)
      return {
        bloques: composeBloquesFromMembers(active),
        total: active.length,
        source: GOBIERNO_SOURCES.diputados,
        updatedAt: active
          .map((d) => d.periodoMandato?.inicio)
          .filter(Boolean)
          .sort()
          .at(-1),
      }
    },
    staleTime: STALE_HOURS,
  })
}
