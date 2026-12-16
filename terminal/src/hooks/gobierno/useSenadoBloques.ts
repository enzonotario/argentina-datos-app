import { useQuery } from '@tanstack/react-query'
import {
  composeBloquesFromSenado,
  fetchSenadoBloques,
  fetchSenadores,
  filterActiveSenadores,
  GOBIERNO_SOURCES,
} from '@/services/gobierno'

const STALE_HOURS = 6 * 60 * 60 * 1000

export function useSenadoresList(options?: { activeOnly?: boolean }) {
  const activeOnly = options?.activeOnly ?? true
  return useQuery({
    queryKey: ['gobierno', 'senadores', { activeOnly }],
    queryFn: async () => {
      const all = await fetchSenadores()
      return activeOnly ? filterActiveSenadores(all) : all
    },
    staleTime: STALE_HOURS,
  })
}

export function useSenadoBloques() {
  return useQuery({
    queryKey: ['gobierno', 'senado', 'bloques'],
    queryFn: async () => {
      const bloques = await fetchSenadoBloques()
      return {
        bloques: composeBloquesFromSenado(bloques),
        raw: bloques,
        total: bloques.reduce((sum, b) => sum + (b.integrantes || b.senadores.length), 0),
        source: GOBIERNO_SOURCES.senado,
        updatedAt: new Date().toISOString(),
      }
    },
    staleTime: STALE_HOURS,
  })
}
