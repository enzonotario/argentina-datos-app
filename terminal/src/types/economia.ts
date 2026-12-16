import { z } from 'zod'

/** Shared point shape used by AD inflation / risk / UVA-style series. */
export const FechaValorSchema = z.object({
  fecha: z.string(),
  valor: z.number(),
})
export type FechaValor = z.infer<typeof FechaValorSchema>

export const InflacionPuntoSchema = FechaValorSchema
export type InflacionPunto = FechaValor

export const DolarCasaSchema = z.enum([
  'oficial',
  'blue',
  'bolsa',
  'contadoconliqui',
  'mayorista',
  'tarjeta',
  'cripto',
  'solidario',
])
export type DolarCasa = z.infer<typeof DolarCasaSchema>

export const DOLAR_CASAS_PRINCIPALES = [
  'oficial',
  'blue',
  'bolsa',
  'contadoconliqui',
] as const satisfies readonly DolarCasa[]

export const DolarCotizacionSchema = z.object({
  casa: z.string(),
  compra: z.number(),
  venta: z.number(),
  fecha: z.string(),
})
export type DolarCotizacion = z.infer<typeof DolarCotizacionSchema> & {
  /** Present when this point was spliced from DolarApi live. */
  live?: true
  fechaActualizacion?: string
}

/** Live quote from dolarapi.com (intraday). */
export const DolarActualSchema = z.object({
  moneda: z.string(),
  casa: z.string(),
  nombre: z.string(),
  compra: z.number(),
  venta: z.number(),
  fechaActualizacion: z.string(),
})
export type DolarActual = z.infer<typeof DolarActualSchema>

export const RiesgoPaisPuntoSchema = FechaValorSchema
export type RiesgoPaisPunto = FechaValor

export const RiesgoPaisActualSchema = z.object({
  valor: z.number(),
  fecha: z.string(),
  variacionPorcentual: z.number(),
  fechaActualizacion: z.string(),
})
export type RiesgoPaisActual = z.infer<typeof RiesgoPaisActualSchema>

export const ReservaPuntoSchema = z.object({
  fecha: z.string(),
  valor: z.number(),
})
export type ReservaPunto = z.infer<typeof ReservaPuntoSchema>

export const SerieGobArPointSchema = z.object({
  date: z.string(),
  value: z.number().nullable(),
})
export type SerieGobArPoint = z.infer<typeof SerieGobArPointSchema>

export const BonoCerSchema = z.object({
  ticker: z.string(),
  precioArs: z.number(),
  tirPorcentaje: z.number(),
  fechaVencimiento: z.string(),
  volumen: z.number(),
})
export type BonoCer = z.infer<typeof BonoCerSchema>

export const BonosCerResponseSchema = z.object({
  fechaActualizacion: z.string(),
  bonos: z.array(BonoCerSchema),
})
export type BonosCerResponse = z.infer<typeof BonosCerResponseSchema>

/** LECAP / BONCAP letter from ArgentinaDatos `/finanzas/letras`. */
export const LetraSchema = z.object({
  ticker: z.string(),
  precioArs: z.number(),
  tnaPorcentaje: z.number(),
  teaPorcentaje: z.number(),
  temPorcentaje: z.number(),
  fechaVencimiento: z.string(),
  /** Legacy scrape fields; the Docta-based feed no longer publishes them. */
  cierreArs: z.number().nullish(),
  variacionPorcentaje: z.number().nullish(),
  volumen: z.number().nullish(),
  volumenEfectivoArs: z.number().nullish(),
  diasAlVencimiento: z.number(),
  paridadPorcentaje: z.number().nullish(),
  /** TNA on a 30/360 basis (Docta). */
  tna360Porcentaje: z.number().nullish(),
  /** Modified duration in years (Docta). */
  duracionAnios: z.number().nullish(),
  monedaCupon: z.string().nullish(),
  /** Present on most rows; some BYMA quotes omit ISIN. */
  isin: z.string().nullish(),
})
export type Letra = z.infer<typeof LetraSchema>

export const LetrasResponseSchema = z.object({
  fechaActualizacion: z.string(),
  letras: z.array(LetraSchema),
})
export type LetrasResponse = z.infer<typeof LetrasResponseSchema>

export type LetraTipo = 'LECAP' | 'BONCAP'

/** Normalized letter row with LECAP/BONCAP classification. */
export interface LetraRow extends Letra {
  tipo: LetraTipo
}

/** Data912 ON currency filter (suffix D / C / O≈ARS). */
export type OnCurrencyFilter = 'D' | 'C' | 'ARS' | 'ALL'

/** Data912 CEDEAR quote currency filter. */
export type CedearCurrencyFilter = 'ARS' | 'D' | 'C'

export type ChartRange = '1M' | '6M' | '1A' | '5A' | '10A' | 'MAX'

export const CHART_RANGES: { id: ChartRange; label: string }[] = [
  { id: '1M', label: '1M' },
  { id: '6M', label: '6M' },
  { id: '1A', label: '1A' },
  { id: '5A', label: '5A' },
  { id: '10A', label: '10A' },
  { id: 'MAX', label: 'MAX' },
]

/** Inflation / long history panels — default 5A to avoid hyperinflation spikes. */
export const INFLATION_RANGES: { id: ChartRange; label: string }[] = [
  { id: '1A', label: '1A' },
  { id: '5A', label: '5A' },
  { id: '10A', label: '10A' },
  { id: 'MAX', label: 'MAX' },
]

export interface SeriesStats {
  last: number | null
  lastDate: string | null
  delta1M: number | null
  delta1A: number | null
  min: number | null
  max: number | null
}

export interface DataSourceMeta {
  agency: string
  url: string
  frequency: string
  unit?: string
  lastDataDate?: string | null
}

/** Latest quote + 1D variation for the FX table. */
export interface DolarQuoteRow {
  casa: string
  compra: number
  venta: number
  fecha: string
  var1d: number | null
  live?: true
  fechaActualizacion?: string
}

/** Data912 live quote (arg_bonds / arg_stocks / …). */
export const Data912QuoteSchema = z.object({
  symbol: z.string(),
  px_bid: z.number(),
  px_ask: z.number(),
  c: z.number(),
  pct_change: z.number(),
  v: z.number(),
  q_op: z.number().optional(),
  q_bid: z.number().optional(),
  q_ask: z.number().optional(),
})
export type Data912Quote = z.infer<typeof Data912QuoteSchema>

export const Data912BondHistoryPointSchema = z.object({
  date: z.string(),
  o: z.number().optional(),
  h: z.number().optional(),
  l: z.number().optional(),
  c: z.number(),
  v: z.number().optional(),
})
export type Data912BondHistoryPoint = z.infer<typeof Data912BondHistoryPointSchema>

export type BonoUsdFamilia = 'Bonar' | 'Global'

/** Normalized hard-currency sovereign quote (USD MEP / series D). */
export interface BonoUsdRow {
  ticker: string
  base: string
  familia: BonoUsdFamilia
  maturityYear: number
  last: number
  pctChange: number
  bid: number
  ask: number
  volume: number
}

export interface BonoUsdPairRow {
  maturityYear: number
  alTicker: string
  gdTicker: string
  alPrice: number | null
  gdPrice: number | null
  spreadPct: number | null
}

export type BcraMonetariaKey =
  | 'baseMonetaria'
  | 'badlar'
  | 'tamar'
  | 'depositos30d'
  | 'cer'
  | 'uva'
  | 'depositos'
  | 'prestamos'

export interface BcraMonetariaVarMeta {
  key: BcraMonetariaKey
  id: number
  label: string
  shortLabel: string
  unit: string
  frequency: string
}
