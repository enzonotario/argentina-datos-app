import { useQueries, useQuery } from '@tanstack/react-query'
import {
  fetchDiputadosActas,
  fetchSenadoActas,
  GOBIERNO_SOURCES,
} from '@/services/gobierno'
import type { ActaVotacion, Camara } from '@/types/gobierno'

const STALE_SESSION = 60 * 60 * 1000

export function useDiputadosActas(year: number) {
  return useQuery({
    queryKey: ['gobierno', 'diputados', 'actas', year],
    queryFn: () => fetchDiputadosActas(year),
    staleTime: STALE_SESSION,
    enabled: Number.isFinite(year) && year >= 2000,
  })
}

export function useSenadoActas(year: number) {
  return useQuery({
    queryKey: ['gobierno', 'senado', 'actas', year],
    queryFn: () => fetchSenadoActas(year),
    staleTime: STALE_SESSION,
    enabled: Number.isFinite(year) && year >= 2000,
  })
}

export function useVotacionesAnio(
  year: number,
  camaras: Camara[] = ['diputados', 'senado'],
) {
  const includeDip = camaras.includes('diputados')
  const includeSen = camaras.includes('senado')

  const results = useQueries({
    queries: [
      {
        queryKey: ['gobierno', 'diputados', 'actas', year],
        queryFn: () => fetchDiputadosActas(year),
        staleTime: STALE_SESSION,
        enabled: includeDip && Number.isFinite(year),
      },
      {
        queryKey: ['gobierno', 'senado', 'actas', year],
        queryFn: () => fetchSenadoActas(year),
        staleTime: STALE_SESSION,
        enabled: includeSen && Number.isFinite(year),
      },
    ],
  })

  const dip = results[0]
  const sen = results[1]

  const data: ActaVotacion[] = [
    ...(includeDip && dip?.data ? dip.data : []),
    ...(includeSen && sen?.data ? sen.data : []),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha))

  const isLoading =
    (includeDip && Boolean(dip?.isLoading)) || (includeSen && Boolean(sen?.isLoading))
  const isFetching =
    (includeDip && Boolean(dip?.isFetching)) || (includeSen && Boolean(sen?.isFetching))
  const isError =
    (includeDip && Boolean(dip?.isError)) || (includeSen && Boolean(sen?.isError))
  const error =
    (includeDip && dip?.error instanceof Error ? dip.error.message : null) ||
    (includeSen && sen?.error instanceof Error ? sen.error.message : null)

  const updatedAt = data[0]?.fecha

  return {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    updatedAt,
    sources: {
      diputados: GOBIERNO_SOURCES.votacionesDiputados,
      senado: GOBIERNO_SOURCES.votacionesSenado,
    },
    diputados: dip,
    senado: sen,
  }
}

/** Latest votes across both chambers for the given year (dashboard / Overview). */
export function useUltimasVotaciones(limit = 12, year = new Date().getFullYear()) {
  const q = useVotacionesAnio(year)
  return {
    ...q,
    data: (q.data ?? []).slice(0, limit),
  }
}
