import { z } from 'zod'

/**
 * Polymarket Gamma API sends some arrays as JSON-encoded strings
 * (`outcomePrices: "[\"0.565\", \"0.435\"]"`). Parse them leniently:
 * malformed or missing values become an empty array.
 */
function jsonStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String)
  if (typeof value !== 'string' || !value.trim()) return []
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

/** Numbers that may arrive as strings (market `volume`) or be missing. */
const LooseNumberSchema = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((v) => {
    if (v == null || v === '') return null
    const n = typeof v === 'number' ? v : Number(v)
    return Number.isFinite(n) ? n : null
  })

export const PolymarketMarketSchema = z.object({
  id: z.coerce.string(),
  question: z.string().nullish(),
  groupItemTitle: z.string().nullish(),
  /** Index 0 = probability of "Yes" (0–1). */
  outcomePrices: z
    .unknown()
    .optional()
    .transform((v) =>
      jsonStringArray(v)
        .map(Number)
        .filter((n) => Number.isFinite(n)),
    ),
  /** Index 0 = CLOB token id of the "Yes" outcome. */
  clobTokenIds: z.unknown().optional().transform(jsonStringArray),
  volume: LooseNumberSchema,
  active: z.boolean().nullish(),
  closed: z.boolean().nullish(),
})
export type PolymarketMarket = z.infer<typeof PolymarketMarketSchema>

export const PolymarketEventSchema = z.object({
  id: z.coerce.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string().nullish(),
  endDate: z.string().nullish(),
  volume: LooseNumberSchema,
  liquidity: LooseNumberSchema,
  image: z.string().nullish(),
  active: z.boolean().nullish(),
  closed: z.boolean().nullish(),
  markets: z.array(PolymarketMarketSchema).default([]),
})
export type PolymarketEvent = z.infer<typeof PolymarketEventSchema>

export const PolymarketPricePointSchema = z.object({
  /** Unix seconds. */
  timestamp: z.number(),
  price: z.number(),
  resolution_seconds: z.number().nullish(),
})

export const PolymarketPriceHistorySchema = z.object({
  data: z.array(PolymarketPricePointSchema).default([]),
  pagination: z
    .object({
      has_more: z.boolean().nullish(),
      next_cursor: z.union([z.string(), z.number()]).nullish(),
    })
    .nullish(),
})

/** One open outcome of an event (a "Yes" market inside a multi-outcome event). */
export interface PolymarketOption {
  marketId: string
  label: string
  /** Yes probability, 0–1. */
  probability: number
  /** Yes token id (for price history), when available. */
  tokenId: string | null
  volume: number | null
}

/** Daily Yes probability (0–1); `date` is the UTC day, YYYY-MM-DD. */
export interface PolymarketHistoryPoint {
  date: string
  probability: number
}

export interface PolymarketEventSummary {
  slug: string
  title: string
  url: string
  endDate: string | null
  volume: number | null
  /** Single open market: the option is "Sí" (Yes). */
  binary: boolean
  leader: PolymarketOption | null
  openOptions: number
}
