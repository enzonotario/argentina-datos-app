import { useQuery } from '@tanstack/react-query'
import {
  fetchComparaDolarHistory,
  fetchComparaDolarProviders,
} from '@/services/comparadolar'
import { LIVE_REFETCH_INTERVAL, STALE } from '@/hooks/economia/stale-time'
import type { ComparaDolarAsset } from '@/types/ahorro'

export function useComparaDolarProviders(asset: ComparaDolarAsset) {
  return useQuery({
    queryKey: ['economia', 'comparadolar', asset],
    queryFn: () => fetchComparaDolarProviders(asset),
    staleTime: STALE.live,
    refetchInterval: LIVE_REFETCH_INTERVAL,
  })
}

export function useComparaDolarHistory(asset: ComparaDolarAsset, slug: string | null) {
  return useQuery({
    queryKey: ['economia', 'comparadolar', asset, 'history', slug],
    queryFn: () => fetchComparaDolarHistory(asset, slug!),
    enabled: Boolean(slug),
    staleTime: STALE.daily,
  })
}
