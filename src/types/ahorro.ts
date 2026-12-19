import { z } from 'zod'

/** Plazo fijo ARS — TNA fields are ratios (0.1925 = 19.25%). */
export const PlazoFijoTramoSchema = z.object({
  montoMinimo: z.number().nullable().optional(),
  montoMaximo: z.number().nullable().optional(),
  plazoMinDias: z.number().nullable().optional(),
  plazoMaxDias: z.number().nullable().optional(),
  tna: z.number(),
  tea: z.number().nullable().optional(),
  etiqueta: z.string().nullable().optional(),
})
export type PlazoFijoTramo = z.infer<typeof PlazoFijoTramoSchema>

export const PlazoFijoSchema = z.object({
  entidad: z.string(),
  logo: z.string().nullable().optional(),
  tnaClientes: z.number().nullable().optional(),
  tnaNoClientes: z.number().nullable().optional(),
  enlace: z.string().nullable().optional(),
  tasas: z.array(PlazoFijoTramoSchema).nullable().optional(),
})
export type PlazoFijo = z.infer<typeof PlazoFijoSchema>

export const PlazoFijoUsdSchema = z.object({
  entidad: z.string(),
  nombreComercial: z.string().nullable().optional(),
  logo: z.string().nullable().optional(),
  moneda: z.string().optional(),
  canal: z.string().nullable().optional(),
  enlace: z.string().nullable().optional(),
  condiciones: z.string().nullable().optional(),
  condicionesCorto: z.string().nullable().optional(),
  tna: z.number().nullable().optional(),
  tea: z.number().nullable().optional(),
  tasas: z.array(PlazoFijoTramoSchema).nullable().optional(),
})
export type PlazoFijoUsd = z.infer<typeof PlazoFijoUsdSchema>

export const RendimientoItemSchema = z.object({
  moneda: z.string(),
  apy: z.number(),
  fecha: z.string().optional(),
  bonusValue: z.number().nullable().optional(),
  bonusThreshold: z.number().nullable().optional(),
})
export type RendimientoItem = z.infer<typeof RendimientoItemSchema>

export const EntidadRendimientoSchema = z.object({
  entidad: z.string(),
  retiroUsdBancario: z.boolean().optional(),
  rendimientos: z.array(RendimientoItemSchema).default([]),
})
export type EntidadRendimiento = z.infer<typeof EntidadRendimientoSchema>

export const CuentaRemuneradaUsdSchema = z.object({
  entidad: z.string(),
  tasa: z.number(),
  tope: z.number().nullable().optional(),
})
export type CuentaRemuneradaUsd = z.infer<typeof CuentaRemuneradaUsdSchema>

export const FciRendimientosSchema = z
  .object({
    valorCuotaparte: z.number().nullable().optional(),
    variacionDiariaPct: z.number().nullable().optional(),
    ultimos7Dias: z.number().nullable().optional(),
    unMes: z.number().nullable().optional(),
    noventaDias: z.number().nullable().optional(),
    cientoOchentaDias: z.number().nullable().optional(),
    enElAnio: z.number().nullable().optional(),
    doceMeses: z.number().nullable().optional(),
    tnaEstimada: z.number().nullable().optional(),
    tnaEstimadaDias: z.number().nullable().optional(),
    tnaEstimadaPeriodo: z.string().nullable().optional(),
  })
  .passthrough()
export type FciRendimientos = z.infer<typeof FciRendimientosSchema>

export const FciFondoSchema = z
  .object({
    fondoId: z.string(),
    claseId: z.string(),
    nombre: z.string(),
    fecha: z.string().nullable().optional(),
    tipoRenta: z.string().nullable().optional(),
    moneda: z.string().nullable().optional(),
    administradora: z.string().nullable().optional(),
    patrimonio: z.number().nullable().optional(),
    horizonte: z.string().nullable().optional(),
    rendimientos: FciRendimientosSchema.nullable().optional(),
  })
  .passthrough()
export type FciFondo = z.infer<typeof FciFondoSchema>

export const FciComparatasasSchema = z.object({
  fechaActualizacion: z.string(),
  fondos: z.array(FciFondoSchema),
})
export type FciComparatasas = z.infer<typeof FciComparatasasSchema>

export const FciMercadoDineroItemSchema = z.object({
  fondo: z.string(),
  tipo: z.string().optional(),
  fecha: z.string().optional(),
  vcp: z.number().optional(),
  ccp: z.number().optional(),
  patrimonio: z.number().optional(),
  horizonte: z.string().optional(),
})
export type FciMercadoDineroItem = z.infer<typeof FciMercadoDineroItemSchema>

export const FciHistoricoPuntoSchema = z
  .object({
    slug: z.string().optional(),
    nombre: z.string().optional(),
    fecha: z.string(),
    valorCuotaparte: z.number().nullable().optional(),
    patrimonio: z.number().nullable().optional(),
    retornoDiario: z.number().nullable().optional(),
    retornoAcumulado: z.number().nullable().optional(),
  })
  .passthrough()
export type FciHistoricoPunto = z.infer<typeof FciHistoricoPuntoSchema>

export const FciHistoricoSchema = z.object({
  fondoId: z.string(),
  claseId: z.string(),
  nombre: z.string(),
  fechaActualizacion: z.string(),
  historico: z.array(FciHistoricoPuntoSchema),
})
export type FciHistorico = z.infer<typeof FciHistoricoSchema>

/**
 * ARS remunerated account / wallet (`/finanzas/fci/otros/ultimo`).
 * `tna` / `tea` are ratios (0.25 = 25%); `tope` 0 means no cap.
 */
export const CuentaRemuneradaArsSchema = z.object({
  fondo: z.string(),
  tna: z.number(),
  tea: z.number().nullable().optional(),
  tope: z.number().nullable().optional(),
  fecha: z.string().nullable().optional(),
  condiciones: z.string().nullable().optional(),
  condicionesCorto: z.string().nullable().optional(),
  plazoMinDias: z.number().nullable().optional(),
  plazoMaxDias: z.number().nullable().optional(),
})
export type CuentaRemuneradaArs = z.infer<typeof CuentaRemuneradaArsSchema>

/** Normalized ARS remunerated account row, rates in percent points. */
export interface CuentaRemuneradaArsRow {
  /** Upstream name (e.g. `UALA PLUS 1`). */
  fondo: string
  /** Display name (e.g. `Uala Plus 1`). */
  nombre: string
  tnaPercent: number
  teaPercent: number | null
  /** ARS cap; null when uncapped. */
  tope: number | null
  fecha: string | null
  condiciones: string | null
  condicionesCorto: string | null
  plazoMinDias: number
  plazoMaxDias: number
  /** Rate requires particular conditions (payroll, business-only, promos…). */
  condicionesEspeciales: boolean
  /** Rate not updated within the freshness window of the dataset. */
  stale: boolean
  /** Counts for "best": immediate availability, fresh, no special conditions. */
  eligible: boolean
}

/** Flat crypto wallet ARS row (from rendimientos, APY). */
export interface BilleteraArsRow {
  entidad: string
  apy: number
  fecha: string | null
  bonusValue?: number
  bonusThreshold?: number
}

export interface PlazoFijoRow {
  entidad: string
  tnaClientes: number | null
  tnaNoClientes: number | null
  tnaBest: number | null
  logo: string | null
  enlace: string | null
}

/** ComparaDólar provider quote. */
export const ComparaDolarProviderSchema = z
  .object({
    slug: z.string(),
    name: z.string().optional(),
    prettyName: z.string().optional(),
    bid: z.number().nullable(),
    ask: z.number().nullable(),
    pct_variation: z.number().nullable().optional(),
    usdType: z.string().nullable().optional(),
    isBank: z.boolean().optional(),
    is24x7: z.boolean().optional(),
    logoUrl: z.string().nullable().optional(),
    url: z.string().nullable().optional(),
    lastSeenAt: z.string().nullable().optional(),
    stale: z.boolean().optional(),
  })
  .passthrough()
export type ComparaDolarProvider = z.infer<typeof ComparaDolarProviderSchema>

export const ComparaDolarHistoryPointSchema = z.object({
  bid: z.number(),
  ask: z.number(),
  timestamp: z.string(),
})
export type ComparaDolarHistoryPoint = z.infer<typeof ComparaDolarHistoryPointSchema>

export type ComparaDolarAsset = 'usd' | 'usdt' | 'usdc'

export const ComparaPixQuoteSchema = z
  .object({
    symbol: z.string(),
    buy: z.number().optional(),
    sell: z.number().optional(),
    spread: z.number().optional(),
    spread_pct: z.number().optional(),
  })
  .passthrough()

export const ComparaPixProviderSchema = z
  .object({
    quotes: z.array(ComparaPixQuoteSchema).default([]),
    logo: z.string().optional(),
    url: z.string().optional(),
    isPix: z.boolean().optional(),
    updatedAt: z.string().optional(),
    stale: z.boolean().optional(),
  })
  .passthrough()

export type ComparaPixProvider = z.infer<typeof ComparaPixProviderSchema>

export interface ComparaPixRow {
  provider: string
  buy: number | null
  sell: number | null
  spreadPct: number | null
  logo: string | null
  url: string | null
  updatedAt: string | null
  stale: boolean
}

/** UVA mortgage offer — `tna` is a ratio (0.065 = 6.5%). */
export const HipotecarioUvaSchema = z.object({
  entidad: z.string(),
  nombreComercial: z.string(),
  tna: z.number(),
  metadata: z.object({
    plazo_max_anios: z.number().nullable().optional(),
    relacion_cuota_ingreso: z.union([z.string(), z.number()]).nullable().optional(),
    financiamiento: z.union([z.string(), z.number()]).nullable().optional(),
  }),
})
export type HipotecarioUva = z.infer<typeof HipotecarioUvaSchema>

/** Normalized UVA mortgage row with TNA in percent points. */
export interface HipotecarioUvaRow {
  entidad: string
  nombreComercial: string
  tnaPercent: number
  plazoMaxAnios: number | null
  relacionCuotaIngreso: string | null
  financiamiento: string | null
}

/** UVA time-deposit with periodic interest — `tna`/`tea` are ratios. */
export const PlazoFijoUvaTasaSchema = z.object({
  nombre: z.string(),
  plazoMinDias: z.number(),
  plazoMaxDias: z.number(),
  tna: z.number(),
  tea: z.number(),
})
export type PlazoFijoUvaTasa = z.infer<typeof PlazoFijoUvaTasaSchema>

export const PlazoFijoUvaPagoPeriodicoSchema = z.object({
  id: z.string(),
  entidad: z.string(),
  logo: z.string().nullable().optional(),
  tasas: z.array(PlazoFijoUvaTasaSchema),
})
export type PlazoFijoUvaPagoPeriodico = z.infer<typeof PlazoFijoUvaPagoPeriodicoSchema>

export interface PlazoFijoUvaPagoPeriodicoRow {
  id: string
  entidad: string
  nombre: string
  plazoMinDias: number
  plazoMaxDias: number
  plazoLabel: string
  tnaPercent: number
  teaPercent: number
}
