import { apiGet, fetchJson } from '@/services/api'
import { API_BASE_URL } from '@/services/api'
import { formatNumber } from '@/lib/format'
import {
  CuentaRemuneradaArsSchema,
  CuentaRemuneradaUsdSchema,
  EntidadRendimientoSchema,
  FciComparatasasSchema,
  FciHistoricoSchema,
  FciMercadoDineroItemSchema,
  HipotecarioUvaSchema,
  PlazoFijoSchema,
  PlazoFijoUvaPagoPeriodicoSchema,
  PlazoFijoUsdSchema,
  type BilleteraArsRow,
  type CuentaRemuneradaArs,
  type CuentaRemuneradaArsRow,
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
  type PlazoFijoUvaPagoPeriodico,
  type PlazoFijoUvaPagoPeriodicoRow,
} from '@/types/ahorro'
import { z } from 'zod'

const PlazoFijoArraySchema = z.array(PlazoFijoSchema)
const PlazoFijoUsdArraySchema = z.array(PlazoFijoUsdSchema)
const RendimientosArraySchema = z.array(EntidadRendimientoSchema)
const CuentasUsdArraySchema = z.array(CuentaRemuneradaUsdSchema)
const CuentasArsArraySchema = z.array(CuentaRemuneradaArsSchema)
const MercadoDineroArraySchema = z.array(FciMercadoDineroItemSchema)
const HipotecarioUvaArraySchema = z.array(HipotecarioUvaSchema)
const PlazoFijoUvaPagoPeriodicoArraySchema = z.array(PlazoFijoUvaPagoPeriodicoSchema)

export const AHORRO_ENDPOINTS = {
  plazoFijo: `${API_BASE_URL}/finanzas/tasas/plazoFijo`,
  plazoFijoUsd: `${API_BASE_URL}/finanzas/tasas/plazoFijoUsd`,
  rendimientos: `${API_BASE_URL}/finanzas/rendimientos`,
  cuentasRemuneradasUsd: `${API_BASE_URL}/finanzas/cuentas-remuneradas-usd`,
  cuentasRemuneradasArs: `${API_BASE_URL}/finanzas/fci/otros/ultimo`,
  fciComparatasas: `${API_BASE_URL}/finanzas/fci/comparatasas`,
  fciMercadoDinero: (fecha: string) =>
    `${API_BASE_URL}/finanzas/fci/mercadoDinero/${encodeURIComponent(fecha)}`,
  fciHistorico: (slug: string) =>
    `${API_BASE_URL}/finanzas/fci/fondos/${encodeURIComponent(slug)}/historico`,
  hipotecariosUva: `${API_BASE_URL}/finanzas/creditos/hipotecariosUva`,
  plazoFijoUvaPagoPeriodico: `${API_BASE_URL}/finanzas/tasas/plazoFijoUvaPagoPeriodico`,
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
  cuentasArs: {
    agency: 'ArgentinaDatos' as const,
    url: AHORRO_ENDPOINTS.cuentasRemuneradasArs,
    frequency: 'Diaria',
    unit: '% TNA',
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
  plazoFijoUvaPagoPeriodico: {
    agency: 'ArgentinaDatos' as const,
    url: AHORRO_ENDPOINTS.plazoFijoUvaPagoPeriodico,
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

/**
 * ARS remunerated accounts whose rate depends on particular conditions
 * (payroll clients, business-only, monthly activity, selected customers).
 * Listed, but never picked as "best".
 */
export const CUENTAS_ARS_CONDICIONES_ESPECIALES: ReadonlySet<string> = new Set([
  'CRESIUM',
  'SUPERVIELLE',
  'UALA PLUS',
  'UALA PLUS 1',
  'UALA PLUS 2',
  'BNA',
  'SUPERVIELLE HIT IOL',
  'BRUBANK CUENTA MAX SELECCIONADA',
])

/** A rate older than this (vs. the newest `fecha` in the dataset) is stale. */
export const CUENTAS_ARS_FRESHNESS_DAYS = 7

const NAME_ACRONYMS: ReadonlySet<string> = new Set(['BNA', 'IOL', 'X'])

/** `FIWIND` → `Fiwind`, `NARANJA X FRASCOS 7-13` → `Naranja X Frascos 7-13`. */
export function prettifyCuentaName(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .map((word) => {
      const upper = word.toUpperCase()
      if (NAME_ACRONYMS.has(upper)) return upper
      const lower = word.toLocaleLowerCase('es-AR')
      return lower.charAt(0).toLocaleUpperCase('es-AR') + lower.slice(1)
    })
    .join(' ')
}

/** Days since epoch for a `YYYY-MM-DD` prefix, or null. */
function isoDayNumber(fecha: string | null | undefined): number | null {
  if (!fecha) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha)
  if (!match) return null
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) / 86_400_000
}

/**
 * Normalize ARS remunerated accounts: ratios → percent points, flag special
 * conditions and stale rates, drop zero-rate tiers; sorted by TNA desc.
 * Missing `plazoMinDias` is treated as immediate availability (T+0).
 */
export function toCuentaRemuneradaArsRows(
  rows: CuentaRemuneradaArs[],
): CuentaRemuneradaArsRow[] {
  const days = rows
    .map((r) => isoDayNumber(r.fecha))
    .filter((d): d is number => d != null)
  const newest = days.length ? Math.max(...days) : null

  return rows
    .filter((r) => Number.isFinite(r.tna) && r.tna > 0)
    .map((r) => {
      const day = isoDayNumber(r.fecha)
      const stale =
        newest == null || day == null || newest - day > CUENTAS_ARS_FRESHNESS_DAYS
      const condicionesEspeciales = CUENTAS_ARS_CONDICIONES_ESPECIALES.has(
        r.fondo.trim().toUpperCase(),
      )
      const plazoMinDias = r.plazoMinDias ?? 0
      return {
        fondo: r.fondo,
        nombre: prettifyCuentaName(r.fondo),
        tnaPercent: r.tna * 100,
        teaPercent: r.tea != null && r.tea > 0 ? r.tea * 100 : null,
        tope: r.tope != null && r.tope > 0 ? r.tope : null,
        fecha: r.fecha ?? null,
        condiciones: r.condiciones?.trim() || null,
        condicionesCorto: r.condicionesCorto?.trim() || null,
        plazoMinDias,
        plazoMaxDias: r.plazoMaxDias ?? plazoMinDias,
        condicionesEspeciales,
        stale,
        eligible: plazoMinDias === 0 && !condicionesEspeciales && !stale,
      }
    })
    .sort(
      (a, b) =>
        b.tnaPercent - a.tnaPercent ||
        (b.teaPercent ?? 0) - (a.teaPercent ?? 0) ||
        a.nombre.localeCompare(b.nombre, 'es'),
    )
}

/** Highest-TNA eligible account (T+0, fresh, no special conditions). */
export function bestCuentaRemuneradaArs(
  rows: CuentaRemuneradaArsRow[],
): CuentaRemuneradaArsRow | null {
  let best: CuentaRemuneradaArsRow | null = null
  for (const row of rows) {
    if (!row.eligible) continue
    if (best == null || row.tnaPercent > best.tnaPercent) best = row
  }
  return best
}

/** `hasta $750.000`, or null when the account has no cap. */
export function cuentaTopeText(tope: number | null | undefined): string | null {
  if (tope == null || !Number.isFinite(tope) || tope <= 0) return null
  return `hasta $${formatNumber(tope, { maximumFractionDigits: 0 })}`
}

/** KPI footer / OG caption: `Fiwind · hasta $750.000`. */
export function cuentaKpiFooter(row: CuentaRemuneradaArsRow | null): string {
  if (!row) return '—'
  const tope = cuentaTopeText(row.tope)
  return tope ? `${row.nombre} · ${tope}` : row.nombre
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

export async function fetchCuentasRemuneradasArs(): Promise<CuentaRemuneradaArs[]> {
  const raw = await apiGet<unknown>('/finanzas/fci/otros/ultimo')
  return CuentasArsArraySchema.parse(raw)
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

export function toPlazoFijoUvaPagoPeriodicoRows(
  providers: PlazoFijoUvaPagoPeriodico[],
): PlazoFijoUvaPagoPeriodicoRow[] {
  const rows: PlazoFijoUvaPagoPeriodicoRow[] = []
  for (const provider of providers) {
    for (const tasa of provider.tasas) {
      rows.push({
        id: `${provider.id}-${tasa.plazoMinDias}-${tasa.plazoMaxDias}`,
        entidad: provider.entidad,
        nombre: tasa.nombre,
        plazoMinDias: tasa.plazoMinDias,
        plazoMaxDias: tasa.plazoMaxDias,
        plazoLabel: `${tasa.plazoMinDias}–${tasa.plazoMaxDias} días`,
        tnaPercent: rateToPercent(tasa.tna) ?? tasa.tna * 100,
        teaPercent: rateToPercent(tasa.tea) ?? tasa.tea * 100,
      })
    }
  }
  return rows.sort(
    (a, b) =>
      a.entidad.localeCompare(b.entidad) || a.plazoMinDias - b.plazoMinDias,
  )
}

export async function fetchPlazoFijoUvaPagoPeriodico(): Promise<
  PlazoFijoUvaPagoPeriodico[]
> {
  const raw = await apiGet<unknown>('/finanzas/tasas/plazoFijoUvaPagoPeriodico')
  return PlazoFijoUvaPagoPeriodicoArraySchema.parse(raw)
}
