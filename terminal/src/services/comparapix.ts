import { fetchJson } from '@/services/api'
import {
  ComparaPixProviderSchema,
  type ComparaPixProvider,
  type ComparaPixRow,
} from '@/types/ahorro'
import { z } from 'zod'

export const COMPARAPIX_BASE = 'https://api.comparapix.ar'
export const COMPARAPIX_SITE = 'https://comparapix.ar'

export const COMPARAPIX_ENDPOINTS = {
  quotes: `${COMPARAPIX_BASE}/quotes`,
} as const

export const COMPARAPIX_SOURCE = {
  agency: 'ComparaPix' as const,
  url: COMPARAPIX_ENDPOINTS.quotes,
  docsUrl: COMPARAPIX_SITE,
  frequency: 'Intradía',
  unit: 'ARS/BRL',
} as const

const QuotesMapSchema = z.record(z.string(), ComparaPixProviderSchema)

export function flattenPixBrlArs(
  map: Record<string, ComparaPixProvider>,
): ComparaPixRow[] {
  const rows: ComparaPixRow[] = []
  for (const [provider, data] of Object.entries(map)) {
    const q = data.quotes.find((x) => x.symbol === 'BRLARS')
    if (!q) continue
    rows.push({
      provider,
      buy: q.buy ?? null,
      sell: q.sell ?? null,
      spreadPct: q.spread_pct ?? null,
      logo: data.logo ?? null,
      url: data.url ?? null,
      updatedAt: data.updatedAt ?? null,
      stale: Boolean(data.stale),
    })
  }
  return rows.sort((a, b) => (a.buy ?? Infinity) - (b.buy ?? Infinity))
}

/**
 * Cheapest provider for the user buying BRL = lowest `buy` (ARS paid per BRL).
 * `sell` is what the provider pays when the user sells BRL, so it is not comparable.
 * Stale quotes are ignored.
 */
export function bestPixBuy(rows: ComparaPixRow[]): ComparaPixRow | null {
  let best: ComparaPixRow | null = null
  for (const row of rows) {
    if (row.stale || row.buy == null || !Number.isFinite(row.buy)) continue
    if (best?.buy == null || row.buy < best.buy) best = row
  }
  return best
}

export async function fetchComparaPixQuotes(): Promise<
  Record<string, ComparaPixProvider>
> {
  const raw = await fetchJson<unknown>(COMPARAPIX_ENDPOINTS.quotes)
  return QuotesMapSchema.parse(raw)
}
