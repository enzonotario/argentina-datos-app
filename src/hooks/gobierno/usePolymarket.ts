import { useMemo } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import {
  findElectionEvent,
  otherEventSummaries,
  polymarketQueries,
  toOptions,
  topOptions,
} from '@/services/polymarket'
import type { PolymarketHistoryPoint, PolymarketOption } from '@/types/polymarket'

/** Open Polymarket events about Argentina + the pinned presidential-winner event. */
export function usePolymarketArgentina() {
  const query = useQuery(polymarketQueries.events())

  const derived = useMemo(() => {
    const events = query.data ?? []
    const election = findElectionEvent(events)
    const options = election ? toOptions(election) : []
    return {
      election,
      options,
      chartOptions: topOptions(options),
      others: otherEventSummaries(events),
    }
  }, [query.data])

  return { ...query, ...derived }
}

export interface OptionHistory {
  option: PolymarketOption
  points: PolymarketHistoryPoint[]
}

/** Daily history for the given options (only those with a Yes token id). */
export function usePolymarketHistories(options: readonly PolymarketOption[]) {
  const withToken = options.filter(
    (o): o is PolymarketOption & { tokenId: string } => o.tokenId != null,
  )

  return useQueries({
    queries: withToken.map((o) => polymarketQueries.history(o.tokenId)),
    combine: (results) => ({
      histories: results.flatMap((r, i): OptionHistory[] =>
        r.data ? [{ option: withToken[i]!, points: r.data }] : [],
      ),
      isLoading: results.some((r) => r.isLoading),
      isError: results.length > 0 && results.every((r) => r.isError),
    }),
  })
}
