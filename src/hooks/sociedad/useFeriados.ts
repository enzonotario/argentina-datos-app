import { useQuery } from '@tanstack/react-query'
import { STALE_ANNUAL } from '@/hooks/sociedad/stale'
import {
  fetchFeriados,
  fetchFeriadosBancarios,
  FERIADOS_SOURCES,
} from '@/services/feriados'

export function useFeriados(year: number) {
  return useQuery({
    queryKey: ['sociedad', 'feriados', year],
    queryFn: async () => {
      const items = await fetchFeriados(year)
      return {
        items,
        source: {
          name: FERIADOS_SOURCES.feriados.name,
          url: FERIADOS_SOURCES.feriados.url(year),
        },
        updatedAt: items.at(-1)?.fecha,
      }
    },
    staleTime: STALE_ANNUAL,
  })
}

export function useFeriadosBancarios(year: number) {
  return useQuery({
    queryKey: ['sociedad', 'feriados-bancarios', year],
    queryFn: async () => {
      const items = await fetchFeriadosBancarios(year)
      return {
        items,
        source: {
          name: FERIADOS_SOURCES.bancarios.name,
          url: FERIADOS_SOURCES.bancarios.url(year),
        },
        updatedAt: items.at(-1)?.fecha,
      }
    },
    staleTime: STALE_ANNUAL,
  })
}
