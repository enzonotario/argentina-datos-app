/**
 * Polymarket prediction markets about Argentina (third-party, not ArgentinaDatos).
 * Both APIs send `access-control-allow-origin: *` and need no auth, so the
 * browser (and the build-time OG resolver) fetch them directly.
 */
import { queryOptions } from '@tanstack/react-query'
import { fetchJson } from '@/services/api'
import {
  PolymarketEventSchema,
  PolymarketPriceHistorySchema,
  type PolymarketEvent,
  type PolymarketEventSummary,
  type PolymarketHistoryPoint,
  type PolymarketOption,
} from '@/types/polymarket'
import { z } from 'zod'

export const POLYMARKET_GAMMA_BASE = 'https://gamma-api.polymarket.com'
export const POLYMARKET_DATA_BASE = 'https://data-api.polymarket.com'
export const POLYMARKET_SITE = 'https://polymarket.com'

/** Pinned event: always fetched, even if it drops out of the tag listing. */
export const ELECTION_EVENT_SLUG = 'argentina-presidential-election-winner'

/** Options below this Yes probability are left out of charts. */
export const MIN_OPTION_PROBABILITY = 0.01
/** Max options whose daily history is fetched for one event. */
export const MAX_HISTORY_OPTIONS = 8

/** Prediction-market prices move intraday; refresh every few minutes. */
export const POLYMARKET_STALE_TIME = 5 * 60 * 1000
/** Daily history buckets change slowly. */
export const POLYMARKET_HISTORY_STALE_TIME = 30 * 60 * 1000

const HISTORY_MAX_PAGES = 10

const EventsSchema = z.array(PolymarketEventSchema)

export const POLYMARKET_ENDPOINTS = {
  /** `limit` > 50 is served gzip-only; browsers and Node fetch send Accept-Encoding. */
  argentinaEvents: `${POLYMARKET_GAMMA_BASE}/events?tag_slug=argentina&closed=false&limit=100`,
  eventBySlug: (slug: string) =>
    `${POLYMARKET_GAMMA_BASE}/events?slug=${encodeURIComponent(slug)}`,
  priceHistory: (tokenId: string, cursor?: string) => {
    const search = new URLSearchParams({
      token_id: tokenId,
      interval: 'max',
      bucket_seconds: '86400',
      limit: '1000',
    })
    if (cursor) search.set('cursor', cursor)
    return `${POLYMARKET_DATA_BASE}/v2/prices-history?${search}`
  },
} as const

export function polymarketEventUrl(slug: string): string {
  return `${POLYMARKET_SITE}/event/${encodeURIComponent(slug)}`
}

/** Source badge for panels: label "Polymarket", link to the public event page. */
export function polymarketSource(slug: string = ELECTION_EVENT_SLUG) {
  return { name: 'Polymarket' as const, url: polymarketEventUrl(slug) }
}

// --- Fetchers ---------------------------------------------------------------

/**
 * Open events tagged "argentina" plus the pinned presidential-winner event.
 * Deduplicated by slug; the pinned event comes first.
 */
export async function fetchArgentinaEvents(): Promise<PolymarketEvent[]> {
  const [tagged, pinned] = await Promise.all([
    fetchJson<unknown>(POLYMARKET_ENDPOINTS.argentinaEvents).then((raw) =>
      EventsSchema.parse(raw),
    ),
    fetchJson<unknown>(POLYMARKET_ENDPOINTS.eventBySlug(ELECTION_EVENT_SLUG)).then(
      (raw) => EventsSchema.parse(raw),
    ),
  ])
  const bySlug = new Map<string, PolymarketEvent>()
  for (const event of [...pinned, ...tagged]) {
    if (!bySlug.has(event.slug)) bySlug.set(event.slug, event)
  }
  return [...bySlug.values()]
}

/** Daily Yes-probability history for one token (follows pagination). */
export async function fetchPriceHistory(
  tokenId: string,
): Promise<PolymarketHistoryPoint[]> {
  const raw: z.infer<typeof PolymarketPriceHistorySchema>['data'] = []
  let cursor: string | undefined
  for (let page = 0; page < HISTORY_MAX_PAGES; page += 1) {
    const res = PolymarketPriceHistorySchema.parse(
      await fetchJson<unknown>(POLYMARKET_ENDPOINTS.priceHistory(tokenId, cursor)),
    )
    raw.push(...res.data)
    const next = res.pagination?.next_cursor
    if (!res.pagination?.has_more || next == null || next === '') break
    cursor = String(next)
  }
  return toDailyHistory(raw)
}

// --- Pure mappers -----------------------------------------------------------

function utcDay(timestampSeconds: number): string {
  return new Date(timestampSeconds * 1000).toISOString().slice(0, 10)
}

/** One point per UTC day (the latest wins, e.g. today's live point), ascending. */
export function toDailyHistory(
  points: ReadonlyArray<{ timestamp: number; price: number }>,
): PolymarketHistoryPoint[] {
  const byDay = new Map<string, { timestamp: number; probability: number }>()
  for (const p of points) {
    if (!Number.isFinite(p.timestamp) || !Number.isFinite(p.price)) continue
    const day = utcDay(p.timestamp)
    const prev = byDay.get(day)
    if (!prev || p.timestamp >= prev.timestamp) {
      byDay.set(day, { timestamp: p.timestamp, probability: p.price })
    }
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, probability: v.probability }))
}

function isOpenMarket(m: PolymarketEvent['markets'][number]): boolean {
  return m.active !== false && m.closed !== true && m.outcomePrices.length > 0
}

/** Open options of an event, sorted by Yes probability (desc). */
export function toOptions(event: PolymarketEvent): PolymarketOption[] {
  return event.markets
    .filter(isOpenMarket)
    .map((m) => ({
      marketId: m.id,
      label: m.groupItemTitle?.trim() || m.question?.trim() || 'Sí',
      probability: m.outcomePrices[0]!,
      tokenId: m.clobTokenIds[0] ?? null,
      volume: m.volume,
    }))
    .sort((a, b) => b.probability - a.probability)
}

/** Options worth charting: probability ≥ `min`, at most `max`. */
export function topOptions(
  options: readonly PolymarketOption[],
  { min = MIN_OPTION_PROBABILITY, max = MAX_HISTORY_OPTIONS } = {},
): PolymarketOption[] {
  return options.filter((o) => o.probability >= min).slice(0, max)
}

export function toEventSummary(event: PolymarketEvent): PolymarketEventSummary {
  const options = toOptions(event)
  const binary = options.length === 1
  const leader = options[0] ?? null
  return {
    slug: event.slug,
    title: event.title,
    url: polymarketEventUrl(event.slug),
    endDate: event.endDate ?? null,
    volume: event.volume,
    binary,
    leader: leader && binary ? { ...leader, label: 'Sí' } : leader,
    openOptions: options.length,
  }
}

export function findElectionEvent(
  events: readonly PolymarketEvent[],
): PolymarketEvent | null {
  return events.find((e) => e.slug === ELECTION_EVENT_SLUG) ?? null
}

/** Other open events (pinned election excluded), by volume desc. */
export function otherEventSummaries(
  events: readonly PolymarketEvent[],
): PolymarketEventSummary[] {
  return events
    .filter((e) => e.slug !== ELECTION_EVENT_SLUG && e.closed !== true)
    .map(toEventSummary)
    .filter((s) => s.leader != null)
    .sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0))
}

/**
 * Change in percentage points between `current` (0–1) and the latest history
 * point at least `days` before the last history day. Null without enough data.
 */
export function changePpOverDays(
  history: readonly PolymarketHistoryPoint[],
  current: number,
  days = 7,
): number | null {
  const last = history.at(-1)
  if (!last || !Number.isFinite(current)) return null
  const cutoff = new Date(`${last.date}T00:00:00Z`)
  cutoff.setUTCDate(cutoff.getUTCDate() - days)
  const cut = cutoff.toISOString().slice(0, 10)
  let ref: PolymarketHistoryPoint | undefined
  for (const p of history) {
    if (p.date <= cut) ref = p
    else break
  }
  if (!ref) return null
  return (current - ref.probability) * 100
}

// --- Query definitions ------------------------------------------------------

export const polymarketQueries = {
  events: () =>
    queryOptions({
      queryKey: ['gobierno', 'polymarket', 'events'] as const,
      queryFn: fetchArgentinaEvents,
      staleTime: POLYMARKET_STALE_TIME,
    }),
  history: (tokenId: string) =>
    queryOptions({
      queryKey: ['gobierno', 'polymarket', 'history', tokenId] as const,
      queryFn: () => fetchPriceHistory(tokenId),
      staleTime: POLYMARKET_HISTORY_STALE_TIME,
    }),
}
