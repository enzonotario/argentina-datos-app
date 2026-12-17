import { useQuery } from '@tanstack/react-query'
import {
  fetchArgBonds,
  fetchArgStocks,
  fetchBondHistory,
  filterBonosUsdMep,
} from '@/services/economia'
import { STALE } from '@/hooks/economia/stale-time'

export function useArgBonds() {
  return useQuery({
    queryKey: ['economia', 'data912', 'arg-bonds'],
    queryFn: fetchArgBonds,
    staleTime: STALE.intraday,
    select: filterBonosUsdMep,
  })
}

export function useArgStocks() {
  return useQuery({
    queryKey: ['economia', 'data912', 'arg-stocks'],
    queryFn: fetchArgStocks,
    staleTime: STALE.intraday,
  })
}

export function useBondHistory(ticker: string | null) {
  return useQuery({
    queryKey: ['economia', 'data912', 'bond-history', ticker],
    queryFn: () => fetchBondHistory(ticker!),
    staleTime: STALE.daily,
    enabled: Boolean(ticker),
  })
}
