import {
  API_BASE_URL,
  BCRA_API_URL,
  apiGet,
  fetchJson,
  seriesGet,
} from '@/services/api'
import {
  BonosCerResponseSchema,
  Data912BondHistoryPointSchema,
  Data912QuoteSchema,
  DolarActualSchema,
  DolarCotizacionSchema,
  FechaValorSchema,
  LetrasResponseSchema,
  RiesgoPaisActualSchema,
  type BcraMonetariaKey,
  type BcraMonetariaVarMeta,
  type BonoUsdFamilia,
  type BonoUsdPairRow,
  type BonoUsdRow,
  type BonosCerResponse,
  type CedearCurrencyFilter,
  type Data912BondHistoryPoint,
  type Data912Quote,
  type DolarActual,
  type DolarCasa,
  type DolarCotizacion,
  type DolarQuoteRow,
  type FechaValor,
  type InflacionPunto,
  type LetraRow,
  type LetraTipo,
  type LetrasResponse,
  type OnCurrencyFilter,
  type ReservaPunto,
  type RiesgoPaisActual,
  type RiesgoPaisPunto,
  type SerieGobArPoint,
} from '@/types/economia'
import { z } from 'zod'

const FechaValorArraySchema = z.array(FechaValorSchema)
const DolarArraySchema = z.array(DolarCotizacionSchema)
const DolarActualArraySchema = z.array(DolarActualSchema)

/** Live FX quotes (CORS *). Keep local — do not add to services/api.ts. */
const DOLARAPI_URL = 'https://dolarapi.com/v1'
/** Data912 market quotes (CORS echoes Origin; educational / indicative). */
const DATA912_URL = 'https://data912.com'

const BcraMonetariaResponseSchema = z.object({
  status: z.number(),
  metadata: z
    .object({
      resultset: z.object({
        count: z.number(),
        offset: z.number(),
        limit: z.number(),
      }),
    })
    .optional(),
  results: z.array(
    z.object({
      idVariable: z.number(),
      detalle: z.array(
        z.object({
          fecha: z.string(),
          valor: z.number(),
        }),
      ),
    }),
  ),
})

/** BCRA Monetarias page size cap (API rejects > 3000). */
const BCRA_PAGE_LIMIT = 3000

/** Reservas internacionales — BCRA variable 1 (millones USD). */
export const RESERVAS_VARIABLE_ID = 1

/**
 * BCRA Estadísticas Monetarias v4 — curated series (verified by description + recency).
 * Stock units are "En millones de ARS" — format with formatMillionScale + bare "ARS".
 * Política monetaria (160) discontinued mid-2025 — not in KPIs; see docs.
 */
export const BCRA_MONETARIA_VARS: Record<BcraMonetariaKey, BcraMonetariaVarMeta> = {
  baseMonetaria: {
    key: 'baseMonetaria',
    id: 15,
    label: 'Base monetaria',
    shortLabel: 'Base mon.',
    unit: 'ARS',
    frequency: 'Diaria',
  },
  badlar: {
    key: 'badlar',
    id: 7,
    label: 'BADLAR bancos privados (TNA)',
    shortLabel: 'BADLAR',
    unit: '% TNA',
    frequency: 'Diaria',
  },
  tamar: {
    key: 'tamar',
    id: 44,
    label: 'TAMAR bancos privados (TNA)',
    shortLabel: 'TAMAR',
    unit: '% TNA',
    frequency: 'Diaria',
  },
  depositos30d: {
    key: 'depositos30d',
    id: 12,
    label: 'Tasa de depósitos a 30 días (TNA)',
    shortLabel: 'Dep. 30d',
    unit: '% TNA',
    frequency: 'Diaria',
  },
  cer: {
    key: 'cer',
    id: 30,
    label: 'CER (base 2.2.02=1)',
    shortLabel: 'CER',
    unit: 'Índice',
    frequency: 'Diaria',
  },
  uva: {
    key: 'uva',
    id: 31,
    label: 'UVA (base 31.3.16=14.05)',
    shortLabel: 'UVA',
    unit: 'ARS',
    frequency: 'Diaria',
  },
  depositos: {
    key: 'depositos',
    id: 91,
    label: 'Depósitos en pesos (sectores público y privado no financieros)',
    shortLabel: 'Depósitos',
    unit: 'ARS',
    frequency: 'Diaria',
  },
  prestamos: {
    key: 'prestamos',
    id: 26,
    label: 'Préstamos de las entidades financieras al sector privado',
    shortLabel: 'Préstamos',
    unit: 'ARS',
    frequency: 'Diaria',
  },
} as const

/** Discontinued BCRA policy rate (last obs. 2025-07-10) — docs/note only. */
export const BCRA_POLITICA_MONETARIA_ID = 160

export const BCRA_MONETARIA_KEYS = Object.keys(
  BCRA_MONETARIA_VARS,
) as BcraMonetariaKey[]

/** Hard-currency sovereign bases (Bonares + Globales). Suffix D = USD MEP. */
export const BONOS_USD_BASES = {
  bonar: ['AL29', 'AL30', 'AL35', 'AE38', 'AL41'] as const,
  global: ['GD29', 'GD30', 'GD35', 'GD38', 'GD41', 'GD46'] as const,
} as const

/** Maturity pairs for AL/AE vs GD price + spread charts. */
export const BONOS_USD_PAIRS: ReadonlyArray<{
  year: number
  al: string
  gd: string
}> = [
  { year: 2029, al: 'AL29', gd: 'GD29' },
  { year: 2030, al: 'AL30', gd: 'GD30' },
  { year: 2035, al: 'AL35', gd: 'GD35' },
  { year: 2038, al: 'AE38', gd: 'GD38' },
  { year: 2041, al: 'AL41', gd: 'GD41' },
]

/** EMAE desestacionalizado (índice base 2004) — level charts. */
export const EMAE_SERIES_ID = '143.3_NO_PR_2004_A_31'
/** EMAE serie original / no desestacionalizada (índice base 2004) — YoY. */
export const EMAE_ORIGINAL_SERIES_ID = '143.3_NO_PR_2004_A_21'

export const ECONOMIA_ENDPOINTS = {
  inflacion: `${API_BASE_URL}/finanzas/indices/inflacion`,
  inflacionInteranual: `${API_BASE_URL}/finanzas/indices/inflacionInteranual`,
  dolares: `${API_BASE_URL}/cotizaciones/dolares`,
  dolarCasa: (casa: string) => `${API_BASE_URL}/cotizaciones/dolares/${casa}`,
  dolaresActual: `${DOLARAPI_URL}/dolares`,
  riesgoPais: `${API_BASE_URL}/finanzas/indices/riesgo-pais`,
  riesgoPaisActual: `${API_BASE_URL}/finanzas/indices/riesgo-pais/actual`,
  reservas: `${BCRA_API_URL}/Monetarias/${RESERVAS_VARIABLE_ID}`,
  bcraMonetarias: `${BCRA_API_URL}/Monetarias`,
  bcraMonetaria: (id: number) => `${BCRA_API_URL}/Monetarias/${id}`,
  emae: `https://apis.datos.gob.ar/series/api/series/?ids=${EMAE_SERIES_ID}`,
  emaeOriginal: `https://apis.datos.gob.ar/series/api/series/?ids=${EMAE_ORIGINAL_SERIES_ID}`,
  bonosCer: `${API_BASE_URL}/finanzas/bonos-cer`,
  letras: `${API_BASE_URL}/finanzas/letras`,
  data912Bonds: `${DATA912_URL}/live/arg_bonds`,
  data912Stocks: `${DATA912_URL}/live/arg_stocks`,
  data912Corp: `${DATA912_URL}/live/arg_corp`,
  data912Cedears: `${DATA912_URL}/live/arg_cedears`,
  data912BondHistory: (ticker: string) =>
    `${DATA912_URL}/historical/bonds/${encodeURIComponent(ticker)}`,
} as const

/** Dual badges for spliced dollar history (ArgentinaDatos) + live (DolarApi). */
export const DOLAR_PANEL_SOURCES = [
  { name: 'ArgentinaDatos' as const, url: ECONOMIA_ENDPOINTS.dolares },
  { name: 'DolarApi' as const, url: ECONOMIA_ENDPOINTS.dolaresActual },
]

export const ECONOMIA_SOURCES = {
  inflacion: {
    agency: 'ArgentinaDatos',
    url: ECONOMIA_ENDPOINTS.inflacion,
    frequency: 'Mensual',
    unit: '%',
  },
  inflacionInteranual: {
    agency: 'ArgentinaDatos',
    url: ECONOMIA_ENDPOINTS.inflacionInteranual,
    frequency: 'Mensual',
    unit: '%',
  },
  dolares: {
    agency: 'ArgentinaDatos',
    url: ECONOMIA_ENDPOINTS.dolares,
    frequency: 'Diaria',
    unit: 'ARS/USD',
  },
  dolaresActual: {
    agency: 'DolarApi',
    url: ECONOMIA_ENDPOINTS.dolaresActual,
    frequency: 'Intradía',
    unit: 'ARS/USD',
  },
  riesgoPais: {
    agency: 'ArgentinaDatos',
    url: ECONOMIA_ENDPOINTS.riesgoPais,
    frequency: 'Diaria (hábil)',
    unit: 'bps',
  },
  reservas: {
    agency: 'BCRA',
    url: ECONOMIA_ENDPOINTS.reservas,
    frequency: 'Diaria',
    unit: 'M USD',
  },
  emae: {
    agency: 'datos.gob.ar',
    url: ECONOMIA_ENDPOINTS.emae,
    frequency: 'Mensual',
    unit: 'Índice 2004=100',
  },
  emaeOriginal: {
    agency: 'datos.gob.ar',
    url: ECONOMIA_ENDPOINTS.emaeOriginal,
    frequency: 'Mensual',
    unit: 'Índice 2004=100 (serie original)',
  },
  bonosCer: {
    agency: 'ArgentinaDatos',
    url: ECONOMIA_ENDPOINTS.bonosCer,
    frequency: 'Intradía / diaria',
    unit: 'ARS / %',
  },
  bonosUsd: {
    agency: 'Data912',
    url: ECONOMIA_ENDPOINTS.data912Bonds,
    frequency: 'Intradía',
    unit: 'USD (serie D)',
  },
  argStocks: {
    agency: 'Data912',
    url: ECONOMIA_ENDPOINTS.data912Stocks,
    frequency: 'Intradía',
    unit: 'ARS',
  },
  letras: {
    agency: 'ArgentinaDatos',
    url: ECONOMIA_ENDPOINTS.letras,
    frequency: 'Intradía',
    unit: '% TEM / TNA',
  },
  ons: {
    agency: 'Data912',
    url: ECONOMIA_ENDPOINTS.data912Corp,
    frequency: 'Intradía',
    unit: 'precio (indicativo)',
  },
  cedears: {
    agency: 'Data912',
    url: ECONOMIA_ENDPOINTS.data912Cedears,
    frequency: 'Intradía',
    unit: 'ARS / USD MEP / CCL',
  },
  monetario: {
    agency: 'BCRA',
    url: ECONOMIA_ENDPOINTS.bcraMonetarias,
    frequency: 'Diaria',
    unit: 'mixto',
  },
} as const

function sortByFechaAsc<T extends { fecha: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export async function fetchInflacionMensual(): Promise<InflacionPunto[]> {
  const raw = await apiGet<unknown>('/finanzas/indices/inflacion')
  return sortByFechaAsc(FechaValorArraySchema.parse(raw))
}

export async function fetchInflacionInteranual(): Promise<InflacionPunto[]> {
  const raw = await apiGet<unknown>('/finanzas/indices/inflacionInteranual')
  return sortByFechaAsc(FechaValorArraySchema.parse(raw))
}

export async function fetchDolares(): Promise<DolarCotizacion[]> {
  const raw = await apiGet<unknown>('/cotizaciones/dolares')
  return sortByFechaAsc(DolarArraySchema.parse(raw))
}

export async function fetchDolarCasa(casa: DolarCasa | string): Promise<DolarCotizacion[]> {
  const raw = await apiGet<unknown>(`/cotizaciones/dolares/${casa}`)
  return sortByFechaAsc(DolarArraySchema.parse(raw))
}

export async function fetchDolaresActual(): Promise<DolarActual[]> {
  const raw = await fetchJson<unknown>(`${DOLARAPI_URL}/dolares`)
  return DolarActualArraySchema.parse(raw)
}

export async function fetchDolarActual(casa: DolarCasa | string): Promise<DolarActual> {
  const raw = await fetchJson<unknown>(`${DOLARAPI_URL}/dolares/${casa}`)
  return DolarActualSchema.parse(raw)
}

/** YYYY-MM-DD calendar day in America/Argentina/Buenos_Aires. */
export function fechaArgentinaFromIso(iso: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso))
}

function livePointFromActual(live: DolarActual): DolarCotizacion {
  return {
    casa: live.casa,
    compra: live.compra,
    venta: live.venta,
    fecha: fechaArgentinaFromIso(live.fechaActualizacion),
    live: true,
    fechaActualizacion: live.fechaActualizacion,
  }
}

/**
 * Splice one live quote onto a single-casa history series.
 * If the live stamp is older than the tip (weekend/holiday carry-forward),
 * drop days after the live fecha so the live quote remains the latest point.
 */
export function mergeDolarHistoryWithLive(
  history: DolarCotizacion[],
  live: DolarActual | null | undefined,
): DolarCotizacion[] {
  if (!live) return history
  const point = livePointFromActual(live)
  const sorted = sortByFechaAsc(history)
  const tipFecha = sorted[sorted.length - 1]?.fecha
  const base =
    tipFecha && point.fecha < tipFecha
      ? sorted.filter((p) => p.fecha <= point.fecha)
      : sorted
  const idx = base.findIndex((p) => p.fecha === point.fecha)
  if (idx >= 0) {
    const next = [...base]
    next[idx] = point
    return next
  }
  return sortByFechaAsc([...base, point])
}

/**
 * Last point whose fecha is strictly before `fecha` (skips same-day duplicates).
 */
export function previousDolarPointByFecha(
  points: DolarCotizacion[],
  fecha: string,
): DolarCotizacion | null {
  let prev: DolarCotizacion | null = null
  for (const p of sortByFechaAsc(points)) {
    if (p.fecha < fecha) prev = p
  }
  return prev
}

/**
 * Δ1D % = latest venta vs the last point with fecha strictly before latest.fecha.
 * Does not skip equal venta values — 0% is valid when the price did not move.
 * (Carry-forward days after a stale live stamp are trimmed in mergeDolarHistoryWithLive.)
 */
export function dolarVar1dPct(points: DolarCotizacion[]): number | null {
  const sorted = sortByFechaAsc(points)
  if (sorted.length === 0) return null
  const last = sorted[sorted.length - 1]!
  const prev = previousDolarPointByFecha(sorted, last.fecha)
  if (!prev || prev.venta === 0) return null
  return ((last.venta - prev.venta) / prev.venta) * 100
}

/** Splice live quotes onto a multi-casa history series (per casa). */
export function mergeDolaresHistoryWithLive(
  history: DolarCotizacion[],
  live: DolarActual[] | null | undefined,
): DolarCotizacion[] {
  if (!live?.length) return history
  const byCasa = new Map<string, DolarCotizacion[]>()
  for (const row of history) {
    const list = byCasa.get(row.casa) ?? []
    list.push(row)
    byCasa.set(row.casa, list)
  }
  for (const quote of live) {
    byCasa.set(quote.casa, mergeDolarHistoryWithLive(byCasa.get(quote.casa) ?? [], quote))
  }
  const merged: DolarCotizacion[] = []
  for (const points of byCasa.values()) {
    merged.push(...points)
  }
  return sortByFechaAsc(merged)
}

export async function fetchRiesgoPais(): Promise<RiesgoPaisPunto[]> {
  const raw = await apiGet<unknown>('/finanzas/indices/riesgo-pais')
  return sortByFechaAsc(FechaValorArraySchema.parse(raw))
}

export async function fetchRiesgoPaisActual(): Promise<RiesgoPaisActual> {
  const raw = await apiGet<unknown>('/finanzas/indices/riesgo-pais/actual')
  return RiesgoPaisActualSchema.parse(raw)
}

export async function fetchRiesgoPaisUltimo(): Promise<FechaValor> {
  const raw = await apiGet<unknown>('/finanzas/indices/riesgo-pais/ultimo')
  return FechaValorSchema.parse(raw)
}

/**
 * BCRA v4 Monetarias/{id}. Newest-first pages; returns ascending by fecha.
 * Paginates until the full resultset is collected (max 3000 per page).
 * Optional `desde`/`hasta` (YYYY-MM-DD) to limit history when full series is huge.
 */
export async function fetchBcraMonetaria(
  idVariable: number,
  opts?: { desde?: string; hasta?: string },
): Promise<ReservaPunto[]> {
  const qs = new URLSearchParams({
    limit: String(BCRA_PAGE_LIMIT),
    offset: '0',
  })
  if (opts?.desde) qs.set('desde', opts.desde)
  if (opts?.hasta) qs.set('hasta', opts.hasta)

  const firstUrl = `${BCRA_API_URL}/Monetarias/${idVariable}?${qs}`
  const firstRaw = await fetchJson<unknown>(firstUrl)
  const first = BcraMonetariaResponseSchema.parse(firstRaw)
  const total = first.metadata?.resultset.count ?? first.results[0]?.detalle.length ?? 0
  const pages: ReservaPunto[] = [...(first.results[0]?.detalle ?? [])]

  for (let offset = BCRA_PAGE_LIMIT; offset < total; offset += BCRA_PAGE_LIMIT) {
    qs.set('offset', String(offset))
    const url = `${BCRA_API_URL}/Monetarias/${idVariable}?${qs}`
    const raw = await fetchJson<unknown>(url)
    const page = BcraMonetariaResponseSchema.parse(raw)
    pages.push(...(page.results[0]?.detalle ?? []))
  }

  const byFecha = new Map<string, number>()
  for (const p of pages) {
    byFecha.set(p.fecha, p.valor)
  }
  return [...byFecha.entries()]
    .map(([fecha, valor]) => ({ fecha, valor }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export async function fetchReservas(): Promise<ReservaPunto[]> {
  return fetchBcraMonetaria(RESERVAS_VARIABLE_ID)
}

/** Last ~5 years of a monetarias variable (enough for 1A/5A charts). */
export async function fetchBcraMonetariaRecent(
  idVariable: number,
  years = 5,
): Promise<ReservaPunto[]> {
  const hasta = new Date()
  const desde = new Date(hasta)
  desde.setFullYear(desde.getFullYear() - years)
  const fmt = (d: Date) => d.toISOString().slice(0, 10)
  return fetchBcraMonetaria(idVariable, { desde: fmt(desde), hasta: fmt(hasta) })
}

export async function fetchEmae(): Promise<SerieGobArPoint[]> {
  const { series } = await seriesGet([EMAE_SERIES_ID], { sort: 'asc' })
  return (series[0] ?? []).map((p) => ({ date: p.date, value: p.value }))
}

/** EMAE serie original (no desestacionalizada) — use for YoY. */
export async function fetchEmaeOriginal(): Promise<SerieGobArPoint[]> {
  const { series } = await seriesGet([EMAE_ORIGINAL_SERIES_ID], { sort: 'asc' })
  return (series[0] ?? []).map((p) => ({ date: p.date, value: p.value }))
}

/** Live `fechaActualizacion` from the newest spliced DolarApi point, if any. */
export function dolarLiveTimestamp(
  ...points: Array<{ live?: true; fechaActualizacion?: string } | null | undefined>
): string | undefined {
  for (const p of points) {
    if (p?.live && p.fechaActualizacion) return p.fechaActualizacion
  }
  return undefined
}

/** YoY % from a monthly index series (value_t / value_{t-12} − 1) × 100. */
export function emaeYoySeries(points: SerieGobArPoint[]): {
  date: string
  value: number
}[] {
  const valid = points.filter(
    (p): p is { date: string; value: number } => p.value != null && Number.isFinite(p.value),
  )
  const out: { date: string; value: number }[] = []
  for (let i = 12; i < valid.length; i++) {
    const cur = valid[i]!
    const prev = valid[i - 12]!
    if (prev.value === 0) continue
    out.push({
      date: cur.date,
      value: ((cur.value - prev.value) / prev.value) * 100,
    })
  }
  return out
}

export async function fetchBonosCer(): Promise<BonosCerResponse> {
  const raw = await apiGet<unknown>('/finanzas/bonos-cer')
  return BonosCerResponseSchema.parse(raw)
}

/** BONCAP if ticker starts with T, else LECAP. */
export function letraTipo(ticker: string): LetraTipo {
  return ticker.toUpperCase().startsWith('T') ? 'BONCAP' : 'LECAP'
}

export function toLetraRows(response: LetrasResponse): LetraRow[] {
  return response.letras
    .map((l) => ({ ...l, tipo: letraTipo(l.ticker) }))
    .sort((a, b) => a.diasAlVencimiento - b.diasAlVencimiento)
}

export function bestLetraByTem(rows: LetraRow[]): LetraRow | null {
  let best: LetraRow | null = null
  for (const row of rows) {
    if (!Number.isFinite(row.temPorcentaje)) continue
    if (best == null || row.temPorcentaje > best.temPorcentaje) best = row
  }
  return best
}

export function bestLecapByTem(rows: LetraRow[]): LetraRow | null {
  return bestLetraByTem(rows.filter((r) => r.tipo === 'LECAP'))
}

export function letraMedianTem(rows: LetraRow[]): number | null {
  const vals = rows
    .map((r) => r.temPorcentaje)
    .filter((v) => Number.isFinite(v))
  if (!vals.length) return null
  const sorted = [...vals].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1]! + sorted[mid]!) / 2
  }
  return sorted[mid]!
}

export function letraShortest(rows: LetraRow[]): LetraRow | null {
  if (!rows.length) return null
  return rows.reduce((a, b) =>
    a.diasAlVencimiento <= b.diasAlVencimiento ? a : b,
  )
}

export function letraLongest(rows: LetraRow[]): LetraRow | null {
  if (!rows.length) return null
  return rows.reduce((a, b) =>
    a.diasAlVencimiento >= b.diasAlVencimiento ? a : b,
  )
}

export async function fetchLetras(): Promise<LetrasResponse> {
  const raw = await apiGet<unknown>('/finanzas/letras')
  return LetrasResponseSchema.parse(raw)
}

const Data912QuoteArraySchema = z.array(Data912QuoteSchema)
const Data912BondHistoryArraySchema = z.array(Data912BondHistoryPointSchema)

export async function fetchData912Quotes(url: string): Promise<Data912Quote[]> {
  const raw = await fetchJson<unknown>(url)
  return Data912QuoteArraySchema.parse(raw)
}

export async function fetchArgBonds(): Promise<Data912Quote[]> {
  return fetchData912Quotes(ECONOMIA_ENDPOINTS.data912Bonds)
}

export async function fetchArgStocks(): Promise<Data912Quote[]> {
  return fetchData912Quotes(ECONOMIA_ENDPOINTS.data912Stocks)
}

export async function fetchArgCorp(): Promise<Data912Quote[]> {
  return fetchData912Quotes(ECONOMIA_ENDPOINTS.data912Corp)
}

export async function fetchArgCedears(): Promise<Data912Quote[]> {
  return fetchData912Quotes(ECONOMIA_ENDPOINTS.data912Cedears)
}

/** Classify ON / corp suffix: D=USD MEP, C=CCL, O (and other)=ARS. */
export function onCurrencyOf(symbol: string): Exclude<OnCurrencyFilter, 'ALL'> {
  const last = symbol.slice(-1).toUpperCase()
  if (last === 'D') return 'D'
  if (last === 'C') return 'C'
  return 'ARS'
}

/** Default: USD MEP (D) with last price > 0. */
export function filterOns(
  quotes: Data912Quote[],
  currency: OnCurrencyFilter = 'D',
): Data912Quote[] {
  return quotes
    .filter((q) => {
      if (!(q.c > 0)) return false
      if (currency === 'ALL') return true
      return onCurrencyOf(q.symbol) === currency
    })
    .sort((a, b) => a.symbol.localeCompare(b.symbol))
}

export function bidAskSpreadPct(bid: number, ask: number): number | null {
  if (!Number.isFinite(bid) || !Number.isFinite(ask) || bid <= 0 || ask <= 0) {
    return null
  }
  const mid = (bid + ask) / 2
  if (mid === 0) return null
  return ((ask - bid) / mid) * 100
}

export function cedearCurrencyOf(
  symbol: string,
): CedearCurrencyFilter {
  if (symbol.endsWith('D')) return 'D'
  if (symbol.endsWith('C')) return 'C'
  return 'ARS'
}

export function filterCedears(
  quotes: Data912Quote[],
  currency: CedearCurrencyFilter = 'ARS',
): Data912Quote[] {
  return quotes
    .filter((q) => cedearCurrencyOf(q.symbol) === currency)
    .sort((a, b) => a.symbol.localeCompare(b.symbol))
}

/** Top gainers/losers with volume > 0. */
export function quoteMovers(
  quotes: Data912Quote[],
  n = 5,
): { gainers: Data912Quote[]; losers: Data912Quote[] } {
  const traded = quotes.filter((q) => q.v > 0)
  const sorted = [...traded].sort((a, b) => b.pct_change - a.pct_change)
  return {
    gainers: sorted.slice(0, n),
    losers: sorted.slice(-n).reverse(),
  }
}

export async function fetchBondHistory(
  ticker: string,
): Promise<Data912BondHistoryPoint[]> {
  const raw = await fetchJson<unknown>(ECONOMIA_ENDPOINTS.data912BondHistory(ticker))
  const points = Data912BondHistoryArraySchema.parse(raw)
  return [...points].sort((a, b) => a.date.localeCompare(b.date))
}

function maturityYearFromBase(base: string): number {
  const m = /(\d{2})$/.exec(base)
  if (!m) return 0
  const yy = Number(m[1])
  return yy >= 50 ? 1900 + yy : 2000 + yy
}

function familiaFromBase(base: string): BonoUsdFamilia {
  return base.startsWith('GD') ? 'Global' : 'Bonar'
}

/** Keep USD MEP (D) quotes for curated Bonares + Globales. */
export function filterBonosUsdMep(quotes: Data912Quote[]): BonoUsdRow[] {
  const allowed = new Set<string>([
    ...BONOS_USD_BASES.bonar.map((b) => `${b}D`),
    ...BONOS_USD_BASES.global.map((b) => `${b}D`),
  ])
  const rows: BonoUsdRow[] = []
  for (const q of quotes) {
    if (!allowed.has(q.symbol)) continue
    const base = q.symbol.slice(0, -1)
    rows.push({
      ticker: q.symbol,
      base,
      familia: familiaFromBase(base),
      maturityYear: maturityYearFromBase(base),
      last: q.c,
      pctChange: q.pct_change,
      bid: q.px_bid,
      ask: q.px_ask,
      volume: q.v,
    })
  }
  return rows.sort((a, b) => {
    if (a.familia !== b.familia) return a.familia.localeCompare(b.familia)
    return a.maturityYear - b.maturityYear || a.ticker.localeCompare(b.ticker)
  })
}

export function bonosUsdPairs(rows: BonoUsdRow[]): BonoUsdPairRow[] {
  const byTicker = new Map(rows.map((r) => [r.ticker, r]))
  return BONOS_USD_PAIRS.map(({ year, al, gd }) => {
    const alRow = byTicker.get(`${al}D`)
    const gdRow = byTicker.get(`${gd}D`)
    const alPrice = alRow?.last ?? null
    const gdPrice = gdRow?.last ?? null
    let spreadPct: number | null = null
    if (alPrice != null && gdPrice != null && alPrice !== 0) {
      spreadPct = ((gdPrice - alPrice) / alPrice) * 100
    }
    return {
      maturityYear: year,
      alTicker: `${al}D`,
      gdTicker: `${gd}D`,
      alPrice,
      gdPrice,
      spreadPct,
    }
  })
}

export function findBonoUsd(rows: BonoUsdRow[], ticker: string): BonoUsdRow | null {
  return rows.find((r) => r.ticker === ticker) ?? null
}

/** Top gainers/losers from ARS stocks (exclude USD/cable suffixes). */
export function stockMovers(
  quotes: Data912Quote[],
  n = 5,
): { gainers: Data912Quote[]; losers: Data912Quote[] } {
  const ars = quotes.filter((q) => !/[CD]$/.test(q.symbol) && !q.symbol.includes('.'))
  const sorted = [...ars].sort((a, b) => b.pct_change - a.pct_change)
  return {
    gainers: sorted.slice(0, n),
    losers: sorted.slice(-n).reverse(),
  }
}

/** Latest venta per casa + 1D % change from a full or single-casa history. */
export function latestDolarQuotes(history: DolarCotizacion[]): DolarQuoteRow[] {
  const byCasa = new Map<string, DolarCotizacion[]>()
  for (const row of history) {
    const list = byCasa.get(row.casa) ?? []
    list.push(row)
    byCasa.set(row.casa, list)
  }

  const rows: DolarQuoteRow[] = []
  for (const [casa, points] of byCasa) {
    const sorted = sortByFechaAsc(points)
    const last = sorted[sorted.length - 1]
    if (!last) continue
    rows.push({
      casa,
      compra: last.compra,
      venta: last.venta,
      fecha: last.fecha,
      var1d: dolarVar1dPct(sorted),
      ...(last.live ? { live: true as const, fechaActualizacion: last.fechaActualizacion } : {}),
    })
  }

  return rows.sort((a, b) => a.casa.localeCompare(b.casa))
}

/** Brecha % of parallel FX vs oficial venta. */
export function computeBrecha(paralelo: number, oficial: number): number | null {
  if (!Number.isFinite(paralelo) || !Number.isFinite(oficial) || oficial === 0) return null
  return ((paralelo - oficial) / oficial) * 100
}

export function lastFechaValor(series: FechaValor[]): FechaValor | null {
  return series.length > 0 ? series[series.length - 1]! : null
}

export function lastDolar(series: DolarCotizacion[]): DolarCotizacion | null {
  return series.length > 0 ? series[series.length - 1]! : null
}
