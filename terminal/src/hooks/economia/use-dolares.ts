import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  fetchDolarActual,
  fetchDolarCasa,
  fetchDolares,
  fetchDolaresActual,
  mergeDolarHistoryWithLive,
  mergeDolaresHistoryWithLive,
} from '@/services/economia'
import type { DolarCasa } from '@/types/economia'
import { LIVE_REFETCH_INTERVAL, STALE } from '@/hooks/economia/stale-time'

export function useDolaresActual() {
  return useQuery({
    queryKey: ['economia', 'dolares', 'actual'],
    queryFn: fetchDolaresActual,
    staleTime: STALE.live,
    refetchInterval: LIVE_REFETCH_INTERVAL,
  })
}

export function useDolarActual(casa: DolarCasa | string) {
  return useQuery({
    queryKey: ['economia', 'dolares', 'actual', casa],
    queryFn: () => fetchDolarActual(casa),
    staleTime: STALE.live,
    refetchInterval: LIVE_REFETCH_INTERVAL,
    enabled: Boolean(casa),
  })
}

/**
 * ArgentinaDatos history with DolarApi live point spliced in.
 * Live failures are ignored — history alone is returned (no panel error).
 */
export function useDolares() {
  const history = useQuery({
    queryKey: ['economia', 'dolares'],
    queryFn: fetchDolares,
    staleTime: STALE.daily,
  })
  const live = useDolaresActual()

  const data = useMemo(() => {
    if (!history.data) return undefined
    if (!live.data || live.isError) return history.data
    return mergeDolaresHistoryWithLive(history.data, live.data)
  }, [history.data, live.data, live.isError])

  return {
    ...history,
    data,
  }
}

/**
 * Single-casa history with DolarApi live point spliced in.
 * Live failures are ignored — history alone is returned (no panel error).
 */
export function useDolarCasa(casa: DolarCasa | string) {
  const history = useQuery({
    queryKey: ['economia', 'dolares', casa],
    queryFn: () => fetchDolarCasa(casa),
    staleTime: STALE.daily,
    enabled: Boolean(casa),
  })
  const live = useDolarActual(casa)

  const data = useMemo(() => {
    if (!history.data) return undefined
    if (!live.data || live.isError) return history.data
    return mergeDolarHistoryWithLive(history.data, live.data)
  }, [history.data, live.data, live.isError])

  return {
    ...history,
    data,
  }
}
