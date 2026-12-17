import { apiGet, fetchJson } from '@/services/api'
import { API_BASE_URL } from '@/services/api'
import {
  CuentaRemuneradaUsdSchema,
  EntidadRendimientoSchema,
  FciComparatasasSchema,
  FciHistoricoSchema,
  FciMercadoDineroItemSchema,
  HipotecarioUvaSchema,
  PlazoFijoSchema,
  PlazoFijoUsdSchema,
  type BilleteraArsRow,
  type CuentaRemuneradaUsd,
  type EntidadRendimiento,
  type FciComparatasas,
  type FciFondo,
  type FciHistorico,
  type FciMercadoDineroItem,
  type HipotecarioUva,
  type HipotecarioUvaRow,
  type PlazoFijo,
  type PlazoFijoRow,
  type PlazoFijoUsd,
} from '@/types/ahorro'
import { z } from 'zod'

const PlazoFijoArraySchema = z.array(PlazoFijoSchema)
const PlazoFijoUsdArraySchema = z.array(PlazoFijoUsdSchema)
const RendimientosArraySchema = z.array(EntidadRendimientoSchema)
const CuentasUsdArraySchema = z.array(CuentaRemuneradaUsdSchema)
const MercadoDineroArraySchema = z.array(FciMercadoDineroItemSchema)
const HipotecarioUvaArraySchema = z.array(HipotecarioUvaSchema)

export const AHORRO_ENDPOINTS = {
  plazoFijo: `${API_BASE_URL}/finanzas/tasas/plazoFijo`,
  plazoFijoUsd: `${API_BASE_URL}/finanzas/tasas/plazoFijoUsd`,
  rendimientos: `${API_BASE_URL}/finanzas/rendimientos`,
  cuentasRemuneradasUsd: `${API_BASE_URL}/finanzas/cuentas-remuneradas-usd`,
  fciComparatasas: `${API_BASE_URL}/finanzas/fci/comparatasas`,
  fciMercadoDinero: (fecha: string) =>
    `${API_BASE_URL}/finanzas/fci/mercadoDinero/${encodeURIComponent(fecha)}`,
  fciHistorico: (slug: string) =>
    `${API_BASE_URL}/finanzas/fci/fondos/${encodeURIComponent(slug)}/historico`,
  hipotecariosUva: `${API_BASE_URL}/finanzas/creditos/hipotecariosUva`,
} as const

export const AHORRO_SOURCES = {
  plazoFijo: {
    agency: 'ArgentinaDatos' as const,
    url: AHORRO_ENDPOINTS.plazoFijo,
    frequency: 'Snapshot / scrape frecuente',
    unit: '% TNA',
  },
  rendimientos: {
    agency: 'ArgentinaDatos' as const,
    url: AHORRO_ENDPOINTS.rendimientos,
    frequency: 'Diaria',
    unit: '% APY',
  },
  cuentasUsd: {
    agency: 'ArgentinaDatos' as const,
    url: AHORRO_ENDPOINTS.cuentasRemuneradasUsd,
    frequency: 'Snapshot',
    unit: '% TNA',
  },
  fci: {
    agency: 'ArgentinaDatos' as const,
    url: AHORRO_ENDPOINTS.fciComparatasas,
    frequency: 'Diaria',
    unit: '% TNA est.',
  },
  hipotecariosUva: {
    agency: 'ArgentinaDatos' as const,
    url: AHORRO_ENDPOINTS.hipotecariosUva,
    frequency: 'Snapshot',
    unit: '% TNA',
  },
} as const

/**
 * Convert AD plazo-fijo / cuenta-USD ratios (0.1925) to percent points (19.25).
 * Values already in percent points (|x| > 1) pass through.
 */
export function rateToPercent(raw: number | null | undefined): number | null {
  if (raw == null || !Number.isFinite(raw)) return null
  if (raw === 0) return 0
  if (Math.abs(raw) <= 1) return raw * 100
  return raw
}

/** Public slug for `/finanzas/fci/fondos/{slug}/historico` (mirrors AD normalizer). */
export function slugificarNombreFondo(nombre: string | null | undefined): string | null {
  if (!nombre) return null
  const slug = String(nombre)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || null
}

function bestTnaFromPlazoFijo(row: PlazoFijo): number | null {
  const candidates: number[] = []
  const clientes = rateToPercent(row.tnaClientes ?? null)
  if (clientes != null) candidates.push(clientes)
  for (const t of row.tasas ?? []) {
    const p = rateToPercent(t.tna)
    if (p != null) candidates.push(p)
  }
  if (!candidates.length) return null
  return Math.max(...candidates)
}

export function toPlazoFijoRows(rows: PlazoFijo[]): PlazoFijoRow[] {
  return rows.map((r) => ({
    entidad: r.entidad,
    tnaClientes: rateToPercent(r.tnaClientes ?? null),
    tnaNoClientes: rateToPercent(r.tnaNoClientes ?? null),
    tnaBest: bestTnaFromPlazoFijo(r),
    logo: r.logo ?? null,
    enlace: r.enlace ?? null,
  }))
}

export function median(values: number[]): number | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1]! + sorted[mid]!) / 2
  }
  return sorted[mid]!
}

export function bestPlazoFijo(rows: PlazoFijoRow[]): PlazoFijoRow | null {
  let best: PlazoFijoRow | null = null
  for (const row of rows) {
    const tna = row.tnaClientes ?? row.tnaBest
    if (tna == null) continue
    if (best == null || (best.tnaClientes ?? best.tnaBest ?? -Infinity) < tna) {
      best = row
    }
  }
  return best
}

export function flattenBilleterasArs(entities: EntidadRendimiento[]): BilleteraArsRow[] {
  const out: BilleteraArsRow[] = []
  for (const e of entities) {
    for (const r of e.rendimientos) {
      if (r.moneda.toUpperCase() !== 'ARS') continue
      out.push({
        entidad: e.entidad,
        apy: r.apy,
        fecha: r.fecha ?? null,
        bonusValue: r.bonusValue ?? undefined,
        bonusThreshold: r.bonusThreshold ?? undefined,
      })
    }
  }
  return out.sort((a, b) => b.apy - a.apy)
}

export function bestBilleteraArs(rows: BilleteraArsRow[]): BilleteraArsRow | null {
  return rows[0] ?? null
}

/** Money-market ARS funds from ComparaTasas curated list. */
export function moneyMarketArsFunds(data: FciComparatasas | null | undefined): FciFondo[] {
  if (!data?.fondos?.length) return []
  return data.fondos
    .filter((f) => {
      const tipo = (f.tipoRenta ?? '').toLowerCase()
      const mon = (f.moneda ?? '').toLowerCase()
      const isMm = tipo.includes('mercado de dinero') || tipo.includes('money market')
      const isArs = mon.includes('peso')
      return isMm && isArs
    })
    .sort((a, b) => {
      const ta = a.rendimientos?.tnaEstimada ?? -Infinity
      const tb = b.rendimientos?.tnaEstimada ?? -Infinity
      return tb - ta
    })
}

export function bestMoneyMarket(funds: FciFondo[]): FciFondo | null {
  return funds[0] ?? null
}

/**
 * Real monthly rate (Fisher) from annual TNA (% points) and monthly CPI (% points).
 *
 * i_m = (1 + TNA/100)^(1/12) − 1
 * π_m = CPI/100
 * r_m = (1 + i_m) / (1 + π_m) − 1
 *
 * Returns real monthly rate in percent points.
 */
export function realMonthlyRateFromTna(
  tnaPercent: number | null | undefined,
  cpiMonthlyPercent: number | null | undefined,
): number | null {
  if (tnaPercent == null || cpiMonthlyPercent == null) return null
  if (!Number.isFinite(tnaPercent) || !Number.isFinite(cpiMonthlyPercent)) return null
  const iAnnual = tnaPercent / 100
  const iMonthly = (1 + iAnnual) ** (1 / 12) - 1
  const piMonthly = cpiMonthlyPercent / 100
  if (piMonthly <= -1) return null
  return ((1 + iMonthly) / (1 + piMonthly) - 1) * 100
}

export const REAL_RATE_FORMULA =
  'i_m = (1 + TNA/100)^(1/12) − 1; r_m = (1 + i_m)/(1 + CPI_m/100) − 1 · TNA = mejor PF; CPI_m = última inflación mensual'

/**
 * TEA-equivalent of a monthly percent print: ((1 + m/100)^12 − 1) × 100.
 * A simplification — it compounds the latest month for twelve months.
 */
export function annualizeMonthlyPercent(
  monthlyPercent: number | null | undefined,
): number | null {
  if (monthlyPercent == null || !Number.isFinite(monthlyPercent)) return null
  if (monthlyPercent <= -100) return null
  return ((1 + monthlyPercent / 100) ** 12 - 1) * 100
}

export async function fetchPlazoFijo(): Promise<PlazoFijo[]> {
  const raw = await apiGet<unknown>('/finanzas/tasas/plazoFijo')
  return PlazoFijoArraySchema.parse(raw)
}

export async function fetchPlazoFijoUsd(): Promise<PlazoFijoUsd[]> {
  const raw = await apiGet<unknown>('/finanzas/tasas/plazoFijoUsd')
  return PlazoFijoUsdArraySchema.parse(raw)
}

export async function fetchRendimientos(): Promise<EntidadRendimiento[]> {
  const raw = await apiGet<unknown>('/finanzas/rendimientos')
  return RendimientosArraySchema.parse(raw)
}

export async function fetchCuentasRemuneradasUsd(): Promise<CuentaRemuneradaUsd[]> {
  const raw = await apiGet<unknown>('/finanzas/cuentas-remuneradas-usd')
  return CuentasUsdArraySchema.parse(raw)
}

export async function fetchFciComparatasas(): Promise<FciComparatasas> {
  const raw = await apiGet<unknown>('/finanzas/fci/comparatasas')
  return FciComparatasasSchema.parse(raw)
}

/** `fecha` accepts `YYYY/MM/DD`, `ultimo`, or `penultimo`. */
export async function fetchFciMercadoDinero(
  fecha: string = 'ultimo',
): Promise<FciMercadoDineroItem[]> {
  const raw = await apiGet<unknown>(
    `/finanzas/fci/mercadoDinero/${encodeURIComponent(fecha)}`,
  )
  return MercadoDineroArraySchema.parse(raw)
}

export async function fetchFciHistorico(slug: string): Promise<FciHistorico> {
  const raw = await fetchJson<unknown>(AHORRO_ENDPOINTS.fciHistorico(slug))
  return FciHistoricoSchema.parse(raw)
}

function metaText(value: string | number | null | undefined): string | null {
  if (value == null) return null
  return String(value)
}

/** Normalize UVA mortgages: TNA ratio → percent; sort ascending (lower = better). */
export function toHipotecarioUvaRows(rows: HipotecarioUva[]): HipotecarioUvaRow[] {
  return rows
    .map((r) => ({
      entidad: r.entidad,
      nombreComercial: r.nombreComercial,
      tnaPercent: rateToPercent(r.tna) ?? r.tna * 100,
      plazoMaxAnios: r.metadata.plazo_max_anios ?? null,
      relacionCuotaIngreso: metaText(r.metadata.relacion_cuota_ingreso),
      financiamiento: metaText(r.metadata.financiamiento),
    }))
    .sort((a, b) => a.tnaPercent - b.tnaPercent)
}

export function bestHipotecarioUva(rows: HipotecarioUvaRow[]): HipotecarioUvaRow | null {
  return rows[0] ?? null
}

export async function fetchHipotecariosUva(): Promise<HipotecarioUva[]> {
  const raw = await apiGet<unknown>('/finanzas/creditos/hipotecariosUva')
  return HipotecarioUvaArraySchema.parse(raw)
}
