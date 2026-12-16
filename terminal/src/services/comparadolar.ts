import { fetchJson } from '@/services/api'
import {
  ComparaDolarHistoryPointSchema,
  ComparaDolarProviderSchema,
  type ComparaDolarAsset,
  type ComparaDolarHistoryPoint,
  type ComparaDolarProvider,
} from '@/types/ahorro'
import { z } from 'zod'

export const COMPARADOLAR_BASE = 'https://api.comparadolar.ar'
export const COMPARADOLAR_DOCS = 'https://comparadolar.ar/docs/'

const ProvidersSchema = z.array(ComparaDolarProviderSchema)
const HistorySchema = z.array(ComparaDolarHistoryPointSchema)

export const COMPARADOLAR_ENDPOINTS = {
  asset: (asset: ComparaDolarAsset) => `${COMPARADOLAR_BASE}/${asset}`,
  providers: (asset: ComparaDolarAsset) => `${COMPARADOLAR_BASE}/${asset}/providers`,
  history: (asset: ComparaDolarAsset, slug: string) =>
    `${COMPARADOLAR_BASE}/${asset}/providers/${encodeURIComponent(slug)}/history`,
} as const

export const COMPARADOLAR_SOURCE = {
  agency: 'ComparaDólar' as const,
  url: COMPARADOLAR_BASE,
  docsUrl: COMPARADOLAR_DOCS,
  frequency: 'Intradía',
  unit: 'ARS',
} as const

export function providerLabel(p: ComparaDolarProvider): string {
  return p.prettyName || p.name || p.slug
}

export function spreadPct(p: ComparaDolarProvider): number | null {
  const bid = p.bid
  const ask = p.ask
  if (
    bid == null ||
    ask == null ||
    !Number.isFinite(bid) ||
    !Number.isFinite(ask) ||
    bid <= 0
  ) {
    return null
  }
  return ((ask - bid) / bid) * 100
}

/** Best price for the user purchasing USD = lowest ask (venta). Stale quotes are ignored. */
export function bestAsk(providers: ComparaDolarProvider[]): ComparaDolarProvider | null {
  let best: ComparaDolarProvider | null = null
  for (const p of providers) {
    if (p.stale || p.ask == null || !Number.isFinite(p.ask)) continue
    if (best == null || best.ask == null || p.ask < best.ask) best = p
  }
  return best
}

/** Best price for the user selling USD = highest bid (compra). Stale quotes are ignored. */
export function bestBid(providers: ComparaDolarProvider[]): ComparaDolarProvider | null {
  let best: ComparaDolarProvider | null = null
  for (const p of providers) {
    if (p.stale || p.bid == null || !Number.isFinite(p.bid)) continue
    if (best == null || best.bid == null || p.bid > best.bid) best = p
  }
  return best
}

export async function fetchComparaDolarProviders(
  asset: ComparaDolarAsset,
): Promise<ComparaDolarProvider[]> {
  const raw = await fetchJson<unknown>(COMPARADOLAR_ENDPOINTS.asset(asset))
  return ProvidersSchema.parse(raw)
}

export async function fetchComparaDolarHistory(
  asset: ComparaDolarAsset,
  slug: string,
): Promise<ComparaDolarHistoryPoint[]> {
  const raw = await fetchJson<unknown>(COMPARADOLAR_ENDPOINTS.history(asset, slug))
  const points = HistorySchema.parse(raw)
  return [...points].sort((a, b) => a.timestamp.localeCompare(b.timestamp))
}
