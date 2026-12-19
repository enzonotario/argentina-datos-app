import { z } from 'zod'
import { formatDate, formatNumber } from '@/lib/format'
import { API_BASE_URL, apiGet } from '@/services/api'
import { rateToPercent, slugificarNombreFondo } from '@/services/ahorro'
import type { EntidadRendimiento, FciFondo, PlazoFijoUsd } from '@/types/ahorro'
import {
  BrokerComisionesResponseSchema,
  CaucionSchema,
  CobrosComisionesResponseSchema,
  CotizacionMonedaSchema,
  CriptopesoSchema,
  FalResponseSchema,
  FciCategoriaFondoSchema,
  FciFondosResponseSchema,
  FciMercadoHistoricoSchema,
  McpProveedorSchema,
  NON_USD_CURRENCIES,
  PlazoFijoPrecancelableSchema,
  PrestamoPersonalBcraSchema,
  PrestamoPersonalSchema,
  RemesasResponseSchema,
  type BrokerComision,
  type BrokerComisionRow,
  type BrokerComisionesResponse,
  type Caucion,
  type CaucionMoneda,
  type CobroComision,
  type CobroComisionRow,
  type CobrosComisionesResponse,
  type CotizacionMoneda,
  type Criptopeso,
  type CriptopesoRow,
  type FalAlternativa,
  type FalResponse,
  type FalRow,
  type FciCategoria,
  type FciCategoriaFondo,
  type FciFondoRow,
  type FciFondosResponse,
  type FciMercadoHistorico,
  type McpProveedor,
  type NonUsdCurrency,
  type PlazoFijoPrecancelable,
  type PlazoFijoPrecancelableRow,
  type PlazoFijoUsdRow,
  type PrestamoPersonal,
  type PrestamoPersonalBcra,
  type PrestamoPersonalBcraRow,
  type PrestamoPersonalRow,
  type RemesasResponse,
  type RendimientoEntidadRow,
} from '@/types/finanzas'

const CotizacionArraySchema = z.array(CotizacionMonedaSchema)
const PrecancelableArraySchema = z.array(PlazoFijoPrecancelableSchema)
const CaucionArraySchema = z.array(CaucionSchema)
const PrestamoArraySchema = z.array(PrestamoPersonalSchema)
const PrestamoBcraArraySchema = z.array(PrestamoPersonalBcraSchema)
const CriptopesoArraySchema = z.array(CriptopesoSchema)
const FciCategoriaArraySchema = z.array(FciCategoriaFondoSchema)
const McpArraySchema = z.array(McpProveedorSchema)

export const FINANZAS_ENDPOINTS = {
  cotizaciones: `${API_BASE_URL}/cotizaciones`,
  cotizacionMoneda: (moneda: string) =>
    `${API_BASE_URL}/cotizaciones/${encodeURIComponent(moneda.toLowerCase())}`,
  riesgoPaisUltimo: `${API_BASE_URL}/finanzas/indices/riesgo-pais/ultimo`,
  riesgoPaisActual: `${API_BASE_URL}/finanzas/indices/riesgo-pais/actual`,
  plazoFijoPrecancelable: `${API_BASE_URL}/finanzas/tasas/plazoFijoPrecancelable`,
  plazoFijoUsd: `${API_BASE_URL}/finanzas/tasas/plazoFijoUsd`,
  cauciones: (moneda: CaucionMoneda) => `${API_BASE_URL}/finanzas/cauciones/${moneda}`,
  hipotecariosUva: `${API_BASE_URL}/finanzas/creditos/hipotecariosUva`,
  prestamosPersonales: `${API_BASE_URL}/finanzas/creditos/prestamosPersonales`,
  prestamosPersonalesBcra: `${API_BASE_URL}/finanzas/creditos/prestamosPersonalesBcra`,
  criptopesos: `${API_BASE_URL}/finanzas/criptopesos`,
  remesas: `${API_BASE_URL}/finanzas/remesas`,
  rendimientos: `${API_BASE_URL}/finanzas/rendimientos`,
  rendimientoEntidad: (entidad: string) =>
    `${API_BASE_URL}/finanzas/rendimientos/${encodeURIComponent(entidad)}`,
  fciCategoria: (categoria: FciCategoria, fecha: string) =>
    `${API_BASE_URL}/finanzas/fci/${categoria}/${encodeURIComponent(fecha)}`,
  fciMercadoHistorico: `${API_BASE_URL}/finanzas/fci/mercado/historico`,
  fciFondos: `${API_BASE_URL}/finanzas/fci/fondos`,
  fciFondoHistorico: (slug: string) =>
    `${API_BASE_URL}/finanzas/fci/fondos/${encodeURIComponent(slug)}/historico`,
  fciComparatasas: `${API_BASE_URL}/finanzas/fci/comparatasas`,
  brokersComisiones: `${API_BASE_URL}/finanzas/brokers/comisiones`,
  cobrosComisiones: `${API_BASE_URL}/finanzas/cobros/comisiones`,
  fal: `${API_BASE_URL}/finanzas/fal`,
  mcp: `${API_BASE_URL}/finanzas/mcp`,
} as const

export const FCI_CATEGORIA_LABELS: Record<FciCategoria, string> = {
  mercadoDinero: 'Mercado de dinero',
  rentaVariable: 'Renta variable',
  rentaFija: 'Renta fija',
  rentaMixta: 'Renta mixta',
  retornoTotal: 'Retorno total',
  otros: 'Otros',
}

function plazoDiasLabel(
  min: number | null | undefined,
  max: number | null | undefined,
): string {
  if (min == null && max == null) return '—'
  if (min != null && max != null && min !== max) return `${min}–${max} d`
  return `${min ?? max} d`
}

export function isNonUsdCurrency(value: string): value is NonUsdCurrency {
  return (NON_USD_CURRENCIES as readonly string[]).includes(value.toUpperCase())
}

/** Latest print per non-USD currency, newest first by currency code. */
export function latestNonUsdQuotes(rows: CotizacionMoneda[]): CotizacionMoneda[] {
  const latest = new Map<string, CotizacionMoneda>()
  for (const row of rows) {
    const moneda = row.moneda.toUpperCase()
    if (!isNonUsdCurrency(moneda)) continue
    const prev = latest.get(moneda)
    if (row.compra == null || row.venta == null) continue
    if (!prev || row.fecha >= prev.fecha) latest.set(moneda, { ...row, moneda })
  }
  return [...latest.values()].sort((a, b) => a.moneda.localeCompare(b.moneda))
}

export function historyForCurrency(
  rows: CotizacionMoneda[],
  moneda: string,
): CotizacionMoneda[] {
  const code = moneda.toUpperCase()
  return rows
    .filter((r) => r.moneda.toUpperCase() === code && r.compra != null && r.venta != null)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export function toPlazoFijoPrecancelableRows(
  rows: PlazoFijoPrecancelable[],
): PlazoFijoPrecancelableRow[] {
  return rows
    .map((r) => ({
      id: r.id,
      entidad: r.entidad,
      plazoLabel: plazoDiasLabel(r.plazoMinDias, r.plazoMaxDias),
      tnaPercent: rateToPercent(r.tna ?? null),
      teaPercent: rateToPercent(r.tea ?? null),
      tnaPrecancelPercent: rateToPercent(r.tnaPrecancelacion ?? null),
      teaPrecancelPercent: rateToPercent(r.teaPrecancelacion ?? null),
    }))
    .sort(
      (a, b) =>
        (b.tnaPercent ?? -Infinity) - (a.tnaPercent ?? -Infinity) ||
        a.entidad.localeCompare(b.entidad, 'es'),
    )
}

export function toPlazoFijoUsdRows(providers: PlazoFijoUsd[]): PlazoFijoUsdRow[] {
  const rows: PlazoFijoUsdRow[] = []
  for (const provider of providers) {
    const entidad = provider.nombreComercial?.trim() || provider.entidad
    const tramos = provider.tasas ?? []
    if (tramos.length === 0) {
      rows.push({
        id: `${provider.entidad}-base`,
        entidad,
        canal: provider.canal ?? null,
        plazoLabel: '—',
        tnaPercent: rateToPercent(provider.tna ?? null),
        teaPercent: rateToPercent(provider.tea ?? null),
      })
      continue
    }
    for (const tasa of tramos) {
      rows.push({
        id: `${provider.entidad}-${tasa.plazoMinDias ?? 'x'}-${tasa.plazoMaxDias ?? 'x'}-${tasa.etiqueta ?? ''}`,
        entidad,
        canal: tasa.etiqueta ?? provider.canal ?? null,
        plazoLabel: plazoDiasLabel(tasa.plazoMinDias, tasa.plazoMaxDias),
        tnaPercent: rateToPercent(tasa.tna),
        teaPercent: rateToPercent(tasa.tea ?? null),
      })
    }
  }
  return rows.sort(
    (a, b) =>
      (b.tnaPercent ?? -Infinity) - (a.tnaPercent ?? -Infinity) ||
      a.entidad.localeCompare(b.entidad, 'es'),
  )
}

export function toPrestamoPersonalRows(rows: PrestamoPersonal[]): PrestamoPersonalRow[] {
  return rows
    .map((r, i) => ({
      id: `${r.entidad}-${r.producto ?? i}-${i}`,
      entidad: r.nombreComercial?.trim() || r.entidad,
      producto: r.producto?.trim() || '—',
      tnaPercent: r.tna == null ? null : r.tna * 100,
      teaPercent: r.tea == null ? null : r.tea * 100,
      cftTeaPercent: r.cftTea == null ? null : r.cftTea * 100,
      plazoMaxMeses: r.metadata?.plazoMaxMeses ?? null,
      condiciones: r.condiciones?.trim() || null,
    }))
    .sort(
      (a, b) =>
        (a.tnaPercent ?? Infinity) - (b.tnaPercent ?? Infinity) ||
        a.entidad.localeCompare(b.entidad, 'es'),
    )
}

/** Keep offers with a published max TEA; catalog rates are ratios. */
export function toPrestamoPersonalBcraRows(
  rows: PrestamoPersonalBcra[],
): PrestamoPersonalBcraRow[] {
  return rows
    .filter((r) => r.teaMax != null && Number.isFinite(r.teaMax) && r.teaMax > 0)
    .map((r, i) => ({
      id: `${r.codigoEntidad ?? r.entidad}-${r.productoCorto ?? r.producto ?? i}-${i}`,
      entidad: r.nombreComercial?.trim() || r.entidad,
      producto: r.productoCorto?.trim() || r.producto?.trim() || '—',
      teaMax: r.teaMax == null ? null : r.teaMax * 100,
      cftTeaMax: r.cftTeaMax == null ? null : r.cftTeaMax * 100,
      plazoMaxMeses: r.metadata?.plazoMaxMeses ?? null,
      montoMax: r.metadata?.montoMax ?? null,
    }))
    .sort(
      (a, b) =>
        (a.teaMax ?? Infinity) - (b.teaMax ?? Infinity) ||
        a.entidad.localeCompare(b.entidad, 'es'),
    )
}

export function toCriptopesoRows(rows: Criptopeso[]): CriptopesoRow[] {
  return rows
    .map((r) => ({
      id: `${r.token}-${r.entidad}`,
      token: r.token,
      entidad: r.entidad,
      tnaPercent: rateToPercent(r.tna) ?? r.tna * 100,
    }))
    .sort((a, b) => b.tnaPercent - a.tnaPercent)
}

export function toFciFondoRows(fondos: FciFondo[]): FciFondoRow[] {
  return fondos
    .map((f) => ({
      id: `${f.fondoId}-${f.claseId}`,
      nombre: f.nombre,
      slug: slugificarNombreFondo(f.nombre),
      tipoRenta: f.tipoRenta ?? null,
      moneda: f.moneda ?? null,
      administradora: f.administradora ?? null,
      patrimonio: f.patrimonio ?? null,
      tnaEstimada: f.rendimientos?.tnaEstimada ?? null,
      unMes: f.rendimientos?.unMes ?? null,
      fecha: f.fecha ?? null,
    }))
    .sort((a, b) => (b.patrimonio ?? -Infinity) - (a.patrimonio ?? -Infinity))
}

export function topFciCategoriaFondos(
  rows: FciCategoriaFondo[],
  limit = 40,
): FciCategoriaFondo[] {
  return [...rows]
    .sort((a, b) => (b.patrimonio ?? -Infinity) - (a.patrimonio ?? -Infinity))
    .slice(0, limit)
}

export const BROKER_PRODUCTO_LABELS: Record<string, string> = {
  acciones: 'Acciones',
  bonos: 'Bonos',
  cedears: 'CEDEARs',
  obligaciones_negociables: 'Obligaciones negociables',
  letras: 'Letras',
  opciones: 'Opciones',
  futuros: 'Futuros',
  fci: 'FCI',
  cauciones: 'Cauciones',
  cheques: 'Cheques',
  licitaciones: 'Licitaciones',
  alquiler_titulos: 'Alquiler de títulos',
}

export const BROKER_PLAN_LABELS: Record<string, string> = {
  gold: 'Gold',
  platinum: 'Platinum',
  black: 'Black',
  digital_account: 'Cuenta digital',
  active_trader: 'Active trader',
  active_trader_plus: 'Active trader plus',
  personas_humanas: 'Personas humanas',
  investor: 'Investor',
  rookie: 'Rookie',
  no_asesorado: 'No asesorado',
  autogestion: 'Autogestión',
  asistida: 'Asistida',
  quicktrade: 'Quicktrade',
}

const BROKER_OPERACION_LABELS: Record<string, string> = {
  ambas: 'Compra y venta',
  compra: 'Compra',
  venta: 'Venta',
  colocadora: 'Colocadora',
  tomadora: 'Tomadora',
}

const TASA_BASE_LABELS: Record<string, string> = {
  mensual: 'mensual',
  anual: 'anual',
  tna: 'TNA',
}

export const COBRO_CANAL_LABELS: Record<string, string> = {
  qr: 'QR',
  pos: 'POS',
  link: 'Link de pago',
  checkout: 'Checkout',
}

export const COBRO_MEDIO_LABELS: Record<string, string> = {
  qr_cuenta: 'Dinero en cuenta',
  debito: 'Débito',
  credito: 'Crédito',
  credito_cuotas: 'Crédito en cuotas',
  prepaga: 'Prepaga',
  amex: 'AMEX',
  otro: 'Otro',
}

/** Turn `alquiler_titulos` into a readable Spanish-friendly label. */
export function humanizeFinanzasSlug(
  value: string,
  labels: Record<string, string> = {},
): string {
  const key = value.trim()
  if (!key) return '—'
  if (labels[key]) return labels[key]
  const spaced = key.replaceAll('_', ' ').replaceAll('-', ' ').trim()
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

function conceptFromCelda(celda: string | null | undefined): string | null {
  if (!celda) return null
  const parts = celda
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean)
  return parts[0] ?? null
}

function brokerDetalle(row: BrokerComision): string {
  const parts: string[] = []
  const operacion = row.operacion?.trim()
  if (operacion && operacion !== 'ambas') {
    parts.push(humanizeFinanzasSlug(operacion, BROKER_OPERACION_LABELS))
  }
  if (row.tasaEsTope) parts.push('tope')
  if (row.tasaBase) {
    parts.push(TASA_BASE_LABELS[row.tasaBase] ?? row.tasaBase)
  }
  if (row.ivaAdicional) parts.push('+ IVA')
  else if (row.incluyeIva) parts.push('IVA incluido')
  if (row.comisionMinima != null) {
    const moneda = row.metadata?.comisionMinimaMoneda
    parts.push(`mín. ${formatNumber(row.comisionMinima)}${moneda ? ` ${moneda}` : ''}`)
  }
  if (row.prorrateoDias != null) parts.push(`prorr. ${row.prorrateoDias} d`)
  if (row.membresiaMensual != null) {
    parts.push(
      `memb. ${formatNumber(row.membresiaMensual)}${row.membresiaIvaAdicional ? ' + IVA' : ''}`,
    )
  }
  const mercado = row.metadata?.mercado?.trim()
  if (mercado) parts.push(mercado === 'exterior' ? 'exterior' : mercado)
  const concept = conceptFromCelda(row.metadata?.celdaOriginal)
  if (concept) parts.push(concept)
  return parts.length ? parts.join(' · ') : '—'
}

function cobroDetalle(row: CobroComision): string {
  const parts: string[] = []
  if (row.arancelEsTope) parts.push('tope')
  if (row.ivaAdicional) parts.push('+ IVA')
  else if (row.incluyeIva) parts.push('IVA incluido')
  if (row.vigenciaDesde) parts.push(`desde ${formatDate(row.vigenciaDesde)}`)
  if (row.vigenciaHasta) parts.push(`hasta ${formatDate(row.vigenciaHasta)}`)
  const condiciones = row.condiciones?.trim()
  if (condiciones) parts.push(condiciones)
  return parts.length ? parts.join(' · ') : '—'
}

function dedupeMappedRows<T>(rows: T[], keyOf: (row: T) => string): T[] {
  const seen = new Set<string>()
  return rows.filter((row) => {
    const key = keyOf(row)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function toBrokerComisionRows(rows: BrokerComision[]): BrokerComisionRow[] {
  const mapped = rows.map((r, i) => {
    const producto = r.producto?.trim() || '—'
    const plan = r.plan ?? null
    const operacion = r.operacion ?? null
    const detalle = brokerDetalle(r)
    return {
      id: `${r.entidad}-${producto}-${plan ?? ''}-${r.moneda ?? ''}-${operacion ?? ''}-${i}`,
      entidad: r.nombreComercial?.trim() || r.entidad,
      producto,
      productoLabel: humanizeFinanzasSlug(producto, BROKER_PRODUCTO_LABELS),
      plan,
      planLabel: plan ? humanizeFinanzasSlug(plan, BROKER_PLAN_LABELS) : '—',
      moneda: r.moneda ?? null,
      operacion,
      operacionLabel: operacion
        ? humanizeFinanzasSlug(operacion, BROKER_OPERACION_LABELS)
        : '—',
      tasaPercent: r.tasa == null ? null : r.tasa * 100,
      derechoMercadoPercent: r.derechoMercado == null ? null : r.derechoMercado * 100,
      detalle,
    }
  })

  return dedupeMappedRows(mapped, (row) =>
    [
      row.entidad,
      row.producto,
      row.plan,
      row.moneda,
      row.operacion,
      row.tasaPercent,
      row.derechoMercadoPercent,
      row.detalle,
    ].join('|'),
  ).sort(
    (a, b) =>
      (a.tasaPercent ?? Infinity) - (b.tasaPercent ?? Infinity) ||
      a.entidad.localeCompare(b.entidad, 'es'),
  )
}

export function toCobroComisionRows(rows: CobroComision[]): CobroComisionRow[] {
  const mapped = rows.map((r, i) => {
    const canal = r.canal ?? null
    const medioPago = r.medioPago ?? null
    const detalle = cobroDetalle(r)
    return {
      id: `${r.entidad}-${r.producto ?? ''}-${canal ?? ''}-${medioPago ?? ''}-${i}`,
      entidad: r.nombreComercial?.trim() || r.entidad,
      producto: r.producto?.trim() || '—',
      canal,
      canalLabel: canal ? humanizeFinanzasSlug(canal, COBRO_CANAL_LABELS) : '—',
      medioPago,
      medioLabel: medioPago ? humanizeFinanzasSlug(medioPago, COBRO_MEDIO_LABELS) : '—',
      arancelPercent: r.arancel == null ? null : r.arancel * 100,
      acreditacion: r.acreditacionLabel ?? null,
      detalle,
    }
  })

  return dedupeMappedRows(mapped, (row) =>
    [
      row.entidad,
      row.producto,
      row.canal,
      row.medioPago,
      row.arancelPercent,
      row.acreditacion,
      row.detalle,
    ].join('|'),
  ).sort(
    (a, b) =>
      (a.arancelPercent ?? Infinity) - (b.arancelPercent ?? Infinity) ||
      a.entidad.localeCompare(b.entidad, 'es'),
  )
}

export function toFalRows(rows: FalAlternativa[]): FalRow[] {
  return rows
    .map((r, i) => ({
      id: `${r.entidad}-${r.plan ?? i}`,
      entidad: r.nombreComercial?.trim() || r.entidad,
      plan: r.nombrePlan?.trim() || r.plan?.trim() || '—',
      horizonte: r.horizonte ?? null,
      comisionPercent: r.comisionAnual == null ? null : r.comisionAnual * 100,
      moneda: r.moneda ?? null,
    }))
    .sort(
      (a, b) =>
        (a.comisionPercent ?? Infinity) - (b.comisionPercent ?? Infinity) ||
        a.entidad.localeCompare(b.entidad, 'es'),
    )
}

export function toRendimientoEntidadRows(
  entity: EntidadRendimiento | undefined,
): RendimientoEntidadRow[] {
  if (!entity) return []
  return entity.rendimientos
    .map((r) => ({
      id: `${entity.entidad}-${r.moneda}`,
      moneda: r.moneda,
      apy: r.apy,
      fecha: r.fecha ?? null,
    }))
    .sort((a, b) => b.apy - a.apy)
}

export async function fetchCotizaciones(): Promise<CotizacionMoneda[]> {
  const raw = await apiGet<unknown>('/cotizaciones')
  return CotizacionArraySchema.parse(raw)
}

export async function fetchCotizacionMoneda(moneda: string): Promise<CotizacionMoneda[]> {
  const raw = await apiGet<unknown>(
    `/cotizaciones/${encodeURIComponent(moneda.toLowerCase())}`,
  )
  return CotizacionArraySchema.parse(raw)
}

export async function fetchPlazoFijoPrecancelable(): Promise<PlazoFijoPrecancelable[]> {
  const raw = await apiGet<unknown>('/finanzas/tasas/plazoFijoPrecancelable')
  return PrecancelableArraySchema.parse(raw)
}

export async function fetchCauciones(moneda: CaucionMoneda): Promise<Caucion[]> {
  const raw = await apiGet<unknown>(`/finanzas/cauciones/${moneda}`)
  return CaucionArraySchema.parse(raw)
}

export async function fetchPrestamosPersonales(): Promise<PrestamoPersonal[]> {
  const raw = await apiGet<unknown>('/finanzas/creditos/prestamosPersonales')
  return PrestamoArraySchema.parse(raw)
}

export async function fetchPrestamosPersonalesBcra(): Promise<PrestamoPersonalBcra[]> {
  const raw = await apiGet<unknown>('/finanzas/creditos/prestamosPersonalesBcra')
  return PrestamoBcraArraySchema.parse(raw)
}

export async function fetchCriptopesos(): Promise<Criptopeso[]> {
  const raw = await apiGet<unknown>('/finanzas/criptopesos')
  return CriptopesoArraySchema.parse(raw)
}

export async function fetchRemesas(): Promise<RemesasResponse> {
  const raw = await apiGet<unknown>('/finanzas/remesas')
  return RemesasResponseSchema.parse(raw)
}

export async function fetchFciCategoria(
  categoria: FciCategoria,
  fecha = 'ultimo',
): Promise<FciCategoriaFondo[]> {
  const raw = await apiGet<unknown>(
    `/finanzas/fci/${categoria}/${encodeURIComponent(fecha)}`,
  )
  return FciCategoriaArraySchema.parse(raw)
}

export async function fetchFciMercadoHistorico(): Promise<FciMercadoHistorico> {
  const raw = await apiGet<unknown>('/finanzas/fci/mercado/historico')
  return FciMercadoHistoricoSchema.parse(raw)
}

export async function fetchFciFondos(): Promise<FciFondosResponse> {
  const raw = await apiGet<unknown>('/finanzas/fci/fondos')
  return FciFondosResponseSchema.parse(raw)
}

export async function fetchBrokerComisiones(): Promise<BrokerComisionesResponse> {
  const raw = await apiGet<unknown>('/finanzas/brokers/comisiones')
  return BrokerComisionesResponseSchema.parse(raw)
}

export async function fetchCobrosComisiones(): Promise<CobrosComisionesResponse> {
  const raw = await apiGet<unknown>('/finanzas/cobros/comisiones')
  return CobrosComisionesResponseSchema.parse(raw)
}

export async function fetchFal(): Promise<FalResponse> {
  const raw = await apiGet<unknown>('/finanzas/fal')
  return FalResponseSchema.parse(raw)
}

export async function fetchMcp(): Promise<McpProveedor[]> {
  const raw = await apiGet<unknown>('/finanzas/mcp')
  return McpArraySchema.parse(raw)
}
