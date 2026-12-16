import { useQueries, useQuery } from '@tanstack/react-query'
import {
  BCRA_MONETARIA_KEYS,
  BCRA_MONETARIA_VARS,
  fetchBcraMonetariaRecent,
} from '@/services/economia'
import { STALE } from '@/hooks/economia/stale-time'
import type { BcraMonetariaKey } from '@/types/economia'

export function useBcraMonetaria(key: BcraMonetariaKey) {
  const meta = BCRA_MONETARIA_VARS[key]
  return useQuery({
    queryKey: ['economia', 'bcra-monetaria', meta.id],
    queryFn: () => fetchBcraMonetariaRecent(meta.id, 5),
    staleTime: STALE.daily,
  })
}

/** Parallel fetch of all curated monetarias series. */
export function useBcraMonetarioBundle() {
  const queries = useQueries({
    queries: BCRA_MONETARIA_KEYS.map((key) => {
      const meta = BCRA_MONETARIA_VARS[key]
      return {
        queryKey: ['economia', 'bcra-monetaria', meta.id] as const,
        queryFn: () => fetchBcraMonetariaRecent(meta.id, 5),
        staleTime: STALE.daily,
      }
    }),
  })

  const byKey = {} as Record<
    BcraMonetariaKey,
    (typeof queries)[number]
  >
  BCRA_MONETARIA_KEYS.forEach((key, i) => {
    byKey[key] = queries[i]!
  })

  return {
    byKey,
    isLoading: queries.some((q) => q.isLoading),
    isError: queries.some((q) => q.isError),
  }
}
