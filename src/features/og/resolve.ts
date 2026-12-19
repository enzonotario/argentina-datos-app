import { absoluteChangeFromPercent } from '@/lib/change'
import {
  formatChange,
  formatCompact,
  formatMillionScale,
  formatNumber,
  formatPp,
  formatProbability,
} from '@/lib/format'
import { memoFetch } from '@/features/og/cache'
import { specsForRoute } from '@/features/og/og-specs'
import type {
  OgBarItem,
  OgChangeTone,
  OgDumbbellItem,
  OgMetricId,
  OgSparkPoint,
  OgTile,
  OgTileSpec,
} from '@/features/og/types'
import { getDataset, listDatasets, type DatasetRow } from '@/features/datasets/catalog'
import { lastChange } from '@/features/overview/lib/overview-stats'
import { kpiFromBundle } from '@/features/sociedad/lib/display'
import { toDolarSpreadRows } from '@/features/economia/lib/dolar-spread'
import {
  bestCuentaRemuneradaArs,
  bestMoneyMarket,
  bestPlazoFijo,
  cuentaKpiFooter,
  fetchCuentasRemuneradasArs,
  fetchFciComparatasas,
  fetchPlazoFijo,
  moneyMarketArsFunds,
  toCuentaRemuneradaArsRows,
  toPlazoFijoRows,
} from '@/services/ahorro'
import {
  BCRA_MONETARIA_VARS,
  RESERVAS_VARIABLE_ID,
  bestLetraByTem,
  BONOS_USD_PAIRS,
  dolarVar1dPct,
  emaeYoySeries,
  fetchArgBonds,
  fetchArgCedears,
  fetchArgCorp,
  fetchBcraMonetariaRecent,
  fetchBonosCer,
  fetchDolarCasa,
  fetchDolaresActual,
  fetchEmae,
  fetchEmaeOriginal,
  fetchInflacionInteranual,
  fetchInflacionMensual,
  fetchLetras,
  fetchRiesgoPais,
  fetchRiesgoPaisActual,
  filterBonosUsdMep,
  filterCedears,
  filterOns,
  findBonoUsd,
  lastDolar,
  lastFechaValor,
  letraMedianTem,
  mergeDolarHistoryWithLive,
  quoteMovers,
  toLetraRows,
} from '@/services/economia'
import {
  composeBloquesFromMembers,
  composeBloquesFromSenado,
  fetchDiputados,
  fetchResultadoFiscal,
  fetchSenadoBloques,
  fetchSenadores,
  filterActiveDiputados,
  filterActiveSenadores,
  latestPoint,
  joinBloqueNames,
  topBloques,
} from '@/services/gobierno'
import {
  fetchDesempleo,
  fetchPoblacion,
  fetchPobrezaPersonas,
  numericPoints,
} from '@/services/sociedad'
import { buildRanking, fetchProvinciasConPoblacion } from '@/services/territorio'
import {
  fetchDelitosDepartamentosAnio,
  fetchDelitosDepartamentosIndex,
} from '@/services/seguridad'
import {
  changePpOverDays,
  fetchArgentinaEvents,
  fetchPriceHistory,
  findElectionEvent,
  toOptions,
  topOptions,
} from '@/services/polymarket'
import type { DolarCasa } from '@/types/economia'
import type { BloqueCount } from '@/types/gobierno'

const SPARK_DEFAULT = 60
const ACCENT_SPARK = '#60a5fa'

function toneFromChange(value: number | null | undefined, invert = false): OgChangeTone {
  if (value == null || !Number.isFinite(value) || value === 0) return 'flat'
  const up = invert ? value < 0 : value > 0
  return up ? 'up' : 'down'
}

function sliceSpark(points: OgSparkPoint[], n: number): OgSparkPoint[] {
  return points.slice(-n)
}

function seriesChange(
  values: number[],
  mode: 'delta' | 'pct' = 'pct',
  { invert = false, deltaUnit }: { invert?: boolean; deltaUnit?: string } = {},
): { text?: string; tone: OgChangeTone; absText?: string } {
  const ch = lastChange(values, mode)
  if (ch == null) return { tone: 'flat' }
  if (mode === 'pct') {
    return {
      text: formatChange(ch, { asPercent: true, asRatio: false }),
      tone: toneFromChange(ch, invert),
    }
  }
  const text = formatChange(ch, { asPercent: false })
  return {
    text: deltaUnit ? `${text} ${deltaUnit}` : text,
    tone: toneFromChange(ch, invert),
  }
}

async function dolarHistory(casa: DolarCasa) {
  const [history, liveAll] = await Promise.all([
    memoFetch(`dolar-casa:${casa}`, () => fetchDolarCasa(casa)),
    memoFetch('dolares-actual', () => fetchDolaresActual()),
  ])
  if (!history) return null
  const live = liveAll?.find((q) => q.casa === casa) ?? null
  return mergeDolarHistoryWithLive(history, live)
}

async function resolveDolarKpi(casa: DolarCasa, label: string): Promise<OgTile | null> {
  const series = await dolarHistory(casa)
  if (!series?.length) return null
  const last = lastDolar(series)
  if (!last) return null
  const change = dolarVar1dPct(series)
  return {
    kind: 'kpi',
    label,
    valueText: formatNumber(last.venta),
    changeText:
      change == null
        ? undefined
        : formatChange(change, { asPercent: true, asRatio: false }),
    changeTone: toneFromChange(change),
    source: 'ArgentinaDatos / DolarApi',
  }
}

async function resolveDolarSpark(
  casa: DolarCasa,
  label: string,
  n: number,
): Promise<OgTile | null> {
  const series = await dolarHistory(casa)
  if (!series?.length) return null
  const last = lastDolar(series)
  if (!last) return null
  const change = dolarVar1dPct(series)
  const points = sliceSpark(
    series.map((p) => ({
      date: p.fechaActualizacion ?? p.fecha,
      value: p.venta,
    })),
    n,
  )
  if (points.length < 2) return null
  return {
    kind: 'sparkline',
    label,
    valueText: formatNumber(last.venta),
    changeText:
      change == null
        ? undefined
        : formatChange(change, { asPercent: true, asRatio: false }),
    changeTone: toneFromChange(change),
    points,
    stroke: ACCENT_SPARK,
    source: 'ArgentinaDatos / DolarApi',
  }
}

async function resolveDolarVsOficial(kind: 'bars' | 'dumbbell'): Promise<OgTile | null> {
  const live = await memoFetch('dolares-actual', () => fetchDolaresActual())
  if (!live?.length) return null
  const rows = toDolarSpreadRows(live).filter((r) =>
    ['oficial', 'blue', 'bolsa', 'contadoconliqui'].includes(r.casa),
  )
  if (rows.length < 2) return null

  if (kind === 'dumbbell') {
    const items: OgDumbbellItem[] = rows.map((r) => ({
      label: r.label,
      left: r.compra,
      right: r.venta,
      note: r.isOficial
        ? undefined
        : `${r.brecha > 0 ? '+' : ''}${formatNumber(r.brecha)}%`,
    }))
    return {
      kind: 'dumbbell',
      label: 'Cotizaciones vs oficial',
      items,
      leftName: 'Compra',
      rightName: 'Venta',
      source: 'DolarApi',
    }
  }

  const oficial = rows.find((r) => r.isOficial)
  const items: OgBarItem[] = rows.map((r) => ({
    label: r.label,
    value: r.venta,
    note: r.isOficial
      ? 'ref.'
      : oficial
        ? `${r.brecha > 0 ? '+' : ''}${formatNumber(r.brecha)}%`
        : undefined,
    highlight: r.isOficial,
  }))
  return {
    kind: 'bars',
    label: 'Dólar · venta',
    items,
    unit: 'ARS',
    source: 'DolarApi',
  }
}

async function resolveRiesgo(
  kind: 'kpi' | 'sparkline',
  n: number,
): Promise<OgTile | null> {
  const [actual, history] = await Promise.all([
    memoFetch('riesgo-actual', () => fetchRiesgoPaisActual()),
    memoFetch('riesgo-history', () => fetchRiesgoPais()),
  ])
  const value = actual?.valor ?? lastFechaValor(history ?? [])?.valor
  if (value == null) return null
  const pct = actual?.variacionPorcentual
  const abs = absoluteChangeFromPercent(value, pct)
  const changeText =
    pct == null ? undefined : formatChange(pct, { asPercent: true, asRatio: false })
  const changeAbsText =
    abs == null ? undefined : `${formatChange(Math.round(abs), { asPercent: false })} pb`
  const tone = toneFromChange(pct, true)

  if (kind === 'kpi') {
    return {
      kind: 'kpi',
      label: 'Riesgo país',
      valueText: formatNumber(value, { maximumFractionDigits: 0 }),
      changeText,
      changeAbsText,
      changeTone: tone,
      source: 'ArgentinaDatos',
    }
  }

  const points = sliceSpark(
    (history ?? []).map((p) => ({ date: p.fecha, value: p.valor })),
    n,
  )
  if (points.length < 2) {
    return {
      kind: 'kpi',
      label: 'Riesgo país',
      valueText: formatNumber(value, { maximumFractionDigits: 0 }),
      changeText,
      changeAbsText,
      changeTone: tone,
      source: 'ArgentinaDatos',
    }
  }
  return {
    kind: 'sparkline',
    label: 'Riesgo país',
    valueText: formatNumber(value, { maximumFractionDigits: 0 }),
    changeText,
    changeAbsText,
    changeTone: tone,
    points,
    stroke: '#d97706',
    source: 'ArgentinaDatos',
  }
}

async function resolveInflacion(
  which: 'mensual' | 'yoy',
  kind: 'kpi' | 'sparkline',
  n: number,
): Promise<OgTile | null> {
  const series =
    which === 'mensual'
      ? await memoFetch('inflacion-mensual', () => fetchInflacionMensual())
      : await memoFetch('inflacion-yoy', () => fetchInflacionInteranual())
  if (!series?.length) return null
  const last = lastFechaValor(series)
  if (!last) return null
  const vals = series.map((p) => p.valor)
  // Lower inflation is good: invert colors; change is in percentage points.
  const ch = seriesChange(vals, 'delta', { invert: true, deltaUnit: 'pp' })
  const label = which === 'mensual' ? 'Inflación mensual' : 'Inflación interanual'
  if (kind === 'kpi') {
    return {
      kind: 'kpi',
      label,
      valueText: formatNumber(last.valor),
      unit: '%',
      changeText: ch.text,
      changeTone: ch.tone,
      source: 'ArgentinaDatos',
    }
  }
  const points = sliceSpark(
    series.map((p) => ({ date: p.fecha, value: p.valor })),
    n,
  )
  if (points.length < 2) return null
  return {
    kind: 'sparkline',
    label,
    valueText: formatNumber(last.valor),
    unit: '%',
    changeText: ch.text,
    changeTone: ch.tone,
    points,
    stroke: '#8b5cf6',
    source: 'ArgentinaDatos',
  }
}

async function resolveReservas(
  kind: 'kpi' | 'sparkline',
  n: number,
): Promise<OgTile | null> {
  const series = await memoFetch('reservas-1y', () =>
    fetchBcraMonetariaRecent(RESERVAS_VARIABLE_ID, 1),
  )
  if (!series?.length) return null
  const last = series[series.length - 1]!
  const vals = series.map((p) => p.valor)
  const ch = seriesChange(vals, 'pct')
  if (kind === 'kpi') {
    return {
      kind: 'kpi',
      label: 'Reservas BCRA',
      valueText: formatMillionScale(last.valor),
      unit: 'USD',
      changeText: ch.text,
      changeTone: ch.tone,
      source: 'BCRA',
    }
  }
  const points = sliceSpark(
    series.map((p) => ({ date: p.fecha, value: p.valor })),
    n,
  )
  if (points.length < 2) return null
  return {
    kind: 'sparkline',
    label: 'Reservas BCRA',
    valueText: formatMillionScale(last.valor),
    unit: 'USD',
    changeText: ch.text,
    changeTone: ch.tone,
    points,
    stroke: '#10b981',
    source: 'BCRA',
  }
}

async function resolveEmae(
  which: 'yoy' | 'nivel',
  kind: 'kpi' | 'sparkline',
  n: number,
): Promise<OgTile | null> {
  if (which === 'yoy') {
    const original = await memoFetch('emae-original', () => fetchEmaeOriginal())
    if (!original) return null
    const yoy = emaeYoySeries(original)
    if (!yoy.length) return null
    const last = yoy[yoy.length - 1]!
    const ch = seriesChange(
      yoy.map((p) => p.value),
      'delta',
    )
    if (kind === 'kpi') {
      return {
        kind: 'kpi',
        label: 'EMAE YoY',
        valueText: formatNumber(last.value),
        unit: '%',
        changeText: ch.text,
        changeTone: ch.tone,
        source: 'datos.gob.ar',
      }
    }
    const points = sliceSpark(
      yoy.map((p) => ({ date: p.date, value: p.value })),
      n,
    )
    if (points.length < 2) return null
    return {
      kind: 'sparkline',
      label: 'EMAE YoY',
      valueText: formatNumber(last.value),
      unit: '%',
      changeText: ch.text,
      changeTone: ch.tone,
      points,
      stroke: '#0ea5e9',
      source: 'datos.gob.ar',
    }
  }

  const series = await memoFetch('emae', () => fetchEmae())
  if (!series) return null
  const pts = series.filter(
    (p): p is { date: string; value: number } =>
      p.value != null && Number.isFinite(p.value),
  )
  if (!pts.length) return null
  const last = pts[pts.length - 1]!
  const ch = seriesChange(
    pts.map((p) => p.value),
    'pct',
  )
  if (kind === 'kpi') {
    return {
      kind: 'kpi',
      label: 'EMAE desest.',
      valueText: formatNumber(last.value),
      changeText: ch.text,
      changeTone: ch.tone,
      source: 'datos.gob.ar',
    }
  }
  const points = sliceSpark(pts, n)
  if (points.length < 2) return null
  return {
    kind: 'sparkline',
    label: 'EMAE desest.',
    valueText: formatNumber(last.value),
    changeText: ch.text,
    changeTone: ch.tone,
    points,
    stroke: '#0ea5e9',
    source: 'datos.gob.ar',
  }
}

async function resolveAhorro(
  which: 'plazo-fijo' | 'billetera' | 'mm',
): Promise<OgTile | null> {
  if (which === 'plazo-fijo') {
    const raw = await memoFetch('plazo-fijo', () => fetchPlazoFijo())
    if (!raw) return null
    const best = bestPlazoFijo(toPlazoFijoRows(raw))
    const tna = best?.tnaClientes ?? best?.tnaBest
    if (best == null || tna == null) return null
    return {
      kind: 'kpi',
      label: 'Mejor plazo fijo',
      valueText: formatNumber(tna),
      unit: '% TNA',
      source: best.entidad,
    }
  }
  if (which === 'billetera') {
    const raw = await memoFetch('cuentas-remuneradas-ars', () =>
      fetchCuentasRemuneradasArs(),
    )
    if (!raw) return null
    const best = bestCuentaRemuneradaArs(toCuentaRemuneradaArsRows(raw))
    if (!best) return null
    return {
      kind: 'kpi',
      label: 'Mejor cuenta / billetera',
      valueText: formatNumber(best.tnaPercent),
      unit: '% TNA',
      // KPI tiles render `caption`, not `source`: carry the entity there.
      caption: cuentaKpiFooter(best),
      source: best.nombre,
    }
  }
  const fci = await memoFetch('fci-comparatasas', () => fetchFciComparatasas())
  if (!fci) return null
  const best = bestMoneyMarket(moneyMarketArsFunds(fci))
  const tna = best?.rendimientos?.tnaEstimada ?? null
  if (!best || tna == null) return null
  return {
    kind: 'kpi',
    label: 'Mejor money market',
    valueText: formatNumber(tna),
    unit: '% TNA',
    source: best.nombre,
  }
}

async function resolveLetras(which: 'best' | 'median' | 'bars'): Promise<OgTile | null> {
  const raw = await memoFetch('letras', () => fetchLetras())
  if (!raw) return null
  const rows = toLetraRows(raw)
  if (!rows.length) return null

  if (which === 'best') {
    const best = bestLetraByTem(rows)
    if (!best) return null
    const varPct = best.variacionPorcentaje
    return {
      kind: 'kpi',
      label: `Mejor TEM · ${best.ticker}`,
      valueText: formatNumber(best.temPorcentaje),
      unit: '%',
      changeText:
        varPct == null
          ? undefined
          : formatChange(varPct, { asPercent: true, asRatio: false }),
      changeTone: toneFromChange(varPct),
      source: 'ArgentinaDatos',
    }
  }
  if (which === 'median') {
    const median = letraMedianTem(rows)
    if (median == null) return null
    return {
      kind: 'kpi',
      label: 'TEM mediana',
      valueText: formatNumber(median),
      unit: '%',
      source: 'ArgentinaDatos',
    }
  }

  const sample = [...rows]
    .sort((a, b) => a.diasAlVencimiento - b.diasAlVencimiento)
    .filter((_, i, arr) => {
      if (arr.length <= 6) return true
      const step = Math.max(1, Math.floor(arr.length / 6))
      return i % step === 0
    })
    .slice(0, 6)
  if (!sample.length) return null
  return {
    kind: 'bars',
    label: 'Curva TEM',
    unit: '%',
    items: sample.map((r) => ({
      label: r.ticker,
      value: r.temPorcentaje,
      note: `${formatNumber(r.temPorcentaje, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% · ${formatNumber(r.diasAlVencimiento, { maximumFractionDigits: 0 })}d`,
    })),
    source: 'ArgentinaDatos',
  }
}

async function resolveBonosUsd(
  which: 'al30d' | 'gd30d' | 'dumbbell',
): Promise<OgTile | null> {
  const quotes = await memoFetch('arg-bonds', () => fetchArgBonds())
  if (!quotes) return null
  const rows = filterBonosUsdMep(quotes)

  if (which === 'dumbbell') {
    const items: OgDumbbellItem[] = []
    for (const p of BONOS_USD_PAIRS.slice(0, 4)) {
      const al = findBonoUsd(rows, `${p.al}D`)
      const gd = findBonoUsd(rows, `${p.gd}D`)
      if (!al || !gd) continue
      const spread = al.last === 0 ? null : ((gd.last - al.last) / al.last) * 100
      items.push({
        label: `${p.al}/${p.gd}`,
        left: al.last,
        right: gd.last,
        note: spread == null ? undefined : `${formatNumber(spread)}%`,
      })
    }
    if (!items.length) return null
    return {
      kind: 'dumbbell',
      label: 'AL vs GD (MEP)',
      items,
      leftName: 'AL',
      rightName: 'GD',
      source: 'Data912',
    }
  }

  const ticker = which === 'al30d' ? 'AL30D' : 'GD30D'
  const row = findBonoUsd(rows, ticker)
  if (!row) return null
  return {
    kind: 'kpi',
    label: ticker,
    valueText: formatNumber(row.last),
    changeText: formatChange(row.pctChange, { asPercent: true, asRatio: false }),
    changeTone: toneFromChange(row.pctChange),
    source: 'Data912',
  }
}

async function resolveBonoCer(kind: 'kpi' | 'bars'): Promise<OgTile | null> {
  const data = await memoFetch('bonos-cer', () => fetchBonosCer())
  if (!data?.bonos?.length) return null
  const sorted = [...data.bonos]
    .filter((b) => Number.isFinite(b.tirPorcentaje))
    .sort((a, b) => b.tirPorcentaje - a.tirPorcentaje)
  const top = sorted[0]
  if (!top) return null
  if (kind === 'kpi') {
    return {
      kind: 'kpi',
      label: `CER · ${top.ticker}`,
      valueText: formatNumber(top.tirPorcentaje),
      unit: '% TIR',
      source: 'ArgentinaDatos',
    }
  }
  return {
    kind: 'bars',
    label: 'Bonos CER · TIR',
    unit: '%',
    items: sorted.slice(0, 5).map((b) => ({
      label: b.ticker,
      value: b.tirPorcentaje,
    })),
    source: 'ArgentinaDatos',
  }
}

async function resolveQuoteMovers(
  which: 'ons' | 'cedears',
  kind: 'kpi' | 'bars',
): Promise<OgTile | null> {
  if (which === 'ons') {
    const raw = await memoFetch('arg-corp', () => fetchArgCorp())
    if (!raw) return null
    const rows = filterOns(raw, 'D')
    const movers = quoteMovers(rows, 5).gainers
    const top = movers[0]
    if (!top) return null
    if (kind === 'kpi') {
      return {
        kind: 'kpi',
        label: `ON · ${top.symbol}`,
        valueText: formatNumber(top.c),
        changeText: formatChange(top.pct_change, { asPercent: true, asRatio: false }),
        changeTone: toneFromChange(top.pct_change),
        source: 'Data912',
      }
    }
    return {
      kind: 'bars',
      label: 'ONs · var %',
      unit: '%',
      items: movers.map((m) => ({
        label: m.symbol,
        value: m.pct_change,
        note: formatNumber(m.c),
      })),
      source: 'Data912',
    }
  }

  const raw = await memoFetch('arg-cedears', () => fetchArgCedears())
  if (!raw) return null
  const rows = filterCedears(raw, 'ARS')
  const movers = quoteMovers(rows, 5).gainers
  const top = movers[0]
  if (!top) return null
  if (kind === 'kpi') {
    return {
      kind: 'kpi',
      label: `CEDEAR · ${top.symbol}`,
      valueText: formatNumber(top.c),
      changeText: formatChange(top.pct_change, { asPercent: true, asRatio: false }),
      changeTone: toneFromChange(top.pct_change),
      source: 'Data912',
    }
  }
  return {
    kind: 'bars',
    label: 'CEDEARs · var %',
    unit: '%',
    items: movers.map((m) => ({
      label: m.symbol,
      value: m.pct_change,
      note: formatNumber(m.c),
    })),
    source: 'Data912',
  }
}

async function resolveMonetario(
  key: 'badlar' | 'tamar' | 'uva' | 'baseMonetaria',
  kind: 'kpi' | 'sparkline',
  n: number,
): Promise<OgTile | null> {
  const meta = BCRA_MONETARIA_VARS[key]
  const series = await memoFetch(`bcra:${key}`, () =>
    fetchBcraMonetariaRecent(meta.id, 1),
  )
  if (!series?.length) return null
  const last = series[series.length - 1]!
  const vals = series.map((p) => p.valor)
  const ch = seriesChange(
    vals,
    key === 'baseMonetaria' || key === 'uva' ? 'pct' : 'delta',
  )
  const valueText =
    key === 'baseMonetaria' ? formatMillionScale(last.valor) : formatNumber(last.valor)
  const unit = key === 'baseMonetaria' ? 'ARS' : key === 'uva' ? 'ARS' : meta.unit

  if (kind === 'kpi') {
    return {
      kind: 'kpi',
      label: meta.shortLabel,
      valueText,
      unit,
      changeText: ch.text,
      changeTone: ch.tone,
      source: 'BCRA',
    }
  }
  const points = sliceSpark(
    series.map((p) => ({ date: p.fecha, value: p.valor })),
    n,
  )
  if (points.length < 2) return null
  return {
    kind: 'sparkline',
    label: meta.shortLabel,
    valueText,
    unit,
    changeText: ch.text,
    changeTone: ch.tone,
    points,
    stroke: '#64748b',
    source: 'BCRA',
  }
}

async function resolveCongreso(
  chamber: 'diputados' | 'senadores',
  kind: 'kpi' | 'bars',
): Promise<OgTile | null> {
  let seats: number
  let bloques: BloqueCount[]
  if (chamber === 'diputados') {
    const raw = await memoFetch('diputados', () => fetchDiputados())
    if (!raw) return null
    const active = filterActiveDiputados(raw)
    seats = active.length
    bloques = composeBloquesFromMembers(active)
  } else {
    const [senadores, senBloques] = await Promise.all([
      memoFetch('senadores', () => fetchSenadores()),
      memoFetch('senado-bloques', () => fetchSenadoBloques()),
    ])
    if (!senadores) return null
    const active = filterActiveSenadores(senadores)
    bloques = senBloques
      ? composeBloquesFromSenado(senBloques)
      : composeBloquesFromMembers(active)
    // Match the dashboard: official bloques define the chamber total.
    seats = senBloques ? bloques.reduce((sum, b) => sum + b.cantidad, 0) : active.length
  }

  const chamberLabel = chamber === 'diputados' ? 'Diputados' : 'Senado'
  const top = topBloques(bloques)
  const tied = top.length > 1
  const topSeats = top[0]?.cantidad

  if (kind === 'kpi') {
    const caption =
      top.length === 0
        ? undefined
        : tied
          ? `Empate (${top.length}) en primer lugar: ${joinBloqueNames(top)} · ${topSeats} bancas c/u`
          : `Mayor bloque: ${top[0]!.nombre} · ${topSeats} bancas`
    return {
      kind: 'kpi',
      label: chamberLabel,
      valueText: formatNumber(seats, { maximumFractionDigits: 0 }),
      unit: 'bancas',
      caption,
      source: 'ArgentinaDatos',
    }
  }

  const tiedNames = new Set(top.map((b) => b.nombre))
  // Always include every bloque tied for first, even past the usual cutoff.
  const shown = bloques.slice(0, Math.min(6, Math.max(5, top.length)))
  return {
    kind: 'bars',
    label: tied
      ? `Bloques · ${chamberLabel} · empate (${top.length})`
      : `Bloques · ${chamberLabel}`,
    items: shown.map((b) => ({
      label: b.nombre.length > 18 ? `${b.nombre.slice(0, 16)}…` : b.nombre,
      value: b.cantidad,
      note:
        tied && tiedNames.has(b.nombre) ? `${b.cantidad} · empate` : String(b.cantidad),
      tied: tied && tiedNames.has(b.nombre),
    })),
    source: 'ArgentinaDatos',
  }
}

async function resolveFiscal(
  kind: 'kpi' | 'sparkline',
  n: number,
): Promise<OgTile | null> {
  const data = await memoFetch('resultado-fiscal', () => fetchResultadoFiscal())
  if (!data?.primario?.points?.length) return null
  const points = data.primario.points
  const last = latestPoint(points)
  if (!last) return null
  const ch = seriesChange(
    points.map((p) => p.value),
    'delta',
  )
  if (kind === 'kpi') {
    return {
      kind: 'kpi',
      label: 'Resultado primario',
      valueText: formatCompact(last.value),
      unit: 'M$',
      changeText: ch.text,
      changeTone: toneFromChange(last.value >= 0 ? 1 : -1, false),
      source: 'datos.gob.ar',
    }
  }
  const spark = sliceSpark(
    points.map((p) => ({ date: p.date, value: p.value })),
    n,
  )
  if (spark.length < 2) return null
  return {
    kind: 'sparkline',
    label: 'Resultado primario',
    valueText: formatCompact(last.value),
    unit: 'M$',
    changeText: ch.text,
    changeTone: toneFromChange(last.value >= 0 ? 1 : -1, false),
    points: spark,
    stroke: last.value >= 0 ? '#34d399' : '#f87171',
    source: 'datos.gob.ar',
  }
}

async function resolveSociedad(
  which: 'desempleo' | 'pobreza' | 'poblacion',
  kind: 'kpi' | 'sparkline',
  n: number,
): Promise<OgTile | null> {
  const bundle =
    which === 'desempleo'
      ? await memoFetch('desempleo', () => fetchDesempleo())
      : which === 'pobreza'
        ? await memoFetch('pobreza', () => fetchPobrezaPersonas())
        : await memoFetch('poblacion', () => fetchPoblacion('anual'))
  if (!bundle) return null
  const kpi = kpiFromBundle(bundle)
  if (kpi.value == null) return null
  const label =
    which === 'desempleo'
      ? 'Desocupación'
      : which === 'pobreza'
        ? 'Pobreza (personas)'
        : 'Población'
  const unit = which === 'poblacion' ? undefined : '%'
  const valueText =
    which === 'poblacion' ? formatCompact(kpi.value) : formatNumber(kpi.value)
  const changeText =
    kpi.change == null
      ? undefined
      : which === 'poblacion'
        ? formatChange(kpi.changePct ?? 0, { asPercent: true, asRatio: false })
        : formatChange(kpi.change, { asPercent: false })
  const tone = toneFromChange(
    which === 'poblacion' ? kpi.changePct : kpi.change,
    which !== 'poblacion',
  )

  if (kind === 'kpi') {
    return {
      kind: 'kpi',
      label,
      valueText,
      unit,
      changeText,
      changeTone: tone,
      source: 'datos.gob.ar',
    }
  }

  const scale = bundle.meta.asRatio ? 100 : 1
  const points = sliceSpark(
    numericPoints(bundle.points).map((p) => ({
      date: p.date,
      value: p.value * scale,
    })),
    n,
  )
  if (points.length < 2) return null
  return {
    kind: 'sparkline',
    label,
    valueText,
    unit,
    changeText,
    changeTone: tone,
    points,
    stroke:
      which === 'pobreza' ? '#fbbf24' : which === 'desempleo' ? '#fb7185' : '#67e8f9',
    source: 'datos.gob.ar',
  }
}

async function resolveProvincias(kind: 'kpi' | 'bars'): Promise<OgTile | null> {
  const rows = await memoFetch('provincias-poblacion', () =>
    fetchProvinciasConPoblacion(),
  )
  if (!rows) return null
  const ranking = buildRanking(rows).filter((r) => r.poblacion != null)
  if (!ranking.length) return null
  const top = ranking[0]!
  if (kind === 'kpi') {
    return {
      kind: 'kpi',
      label: top.nombre,
      valueText: formatCompact(top.poblacion!),
      unit: 'hab.',
      source: 'Georef / datos.gob.ar',
    }
  }
  return {
    kind: 'bars',
    label: 'Población provincial',
    items: ranking.slice(0, 6).map((r) => ({
      label: r.nombre.length > 14 ? `${r.nombre.slice(0, 12)}…` : r.nombre,
      value: r.poblacion!,
      note: formatCompact(r.poblacion!),
    })),
    source: 'Georef / datos.gob.ar',
  }
}

async function resolveDelitosTotal(): Promise<OgTile | null> {
  const index = await memoFetch('delitos-index', () =>
    fetchDelitosDepartamentosIndex(),
  )
  if (!index) return null
  const year = await memoFetch(`delitos-deptos-${index.ultimoAnio}`, () =>
    fetchDelitosDepartamentosAnio(index.ultimoAnio),
  )
  if (!year?.totales) return null
  return {
    kind: 'kpi',
    label: `Hechos ${year.anio}`,
    valueText: formatCompact(year.totales.hechos),
    unit: 'hechos',
    caption: 'Total país · todos los delitos',
    source: 'ArgentinaDatos',
  }
}

async function resolveDatasetsCount(kind: 'kpi' | 'bars'): Promise<OgTile | null> {
  const datasets = listDatasets()
  const counts = new Map<string, number>()
  for (const d of datasets) {
    counts.set(d.category, (counts.get(d.category) ?? 0) + 1)
  }
  if (kind === 'kpi') {
    return {
      kind: 'kpi',
      label: 'Datasets',
      valueText: formatNumber(datasets.length, { maximumFractionDigits: 0 }),
      source: 'ArgentinaDatos',
    }
  }
  return {
    kind: 'bars',
    label: 'Catálogo por categoría',
    items: [...counts.entries()].map(([label, value]) => ({
      label,
      value,
      note: String(value),
    })),
    source: 'ArgentinaDatos',
  }
}

async function resolveElecciones(
  which: 'bars' | 1 | 2 | 3,
): Promise<OgTile | null> {
  const events = await memoFetch('polymarket-events', () => fetchArgentinaEvents())
  const election = events ? findElectionEvent(events) : null
  if (!election) return null
  const options = topOptions(toOptions(election), { max: 6 })
  if (!options.length) return null

  if (which === 'bars') {
    return {
      kind: 'bars',
      label: 'Ganador presidencial 2027',
      unit: '%',
      items: options.map((o, i) => ({
        label: o.label.length > 18 ? `${o.label.slice(0, 16)}…` : o.label,
        value: o.probability * 100,
        note: formatProbability(o.probability),
        highlight: i === 0,
      })),
      source: 'Polymarket',
    }
  }

  const option = options[which - 1]
  if (!option) return null
  const history = option.tokenId
    ? await memoFetch(`polymarket-history:${option.tokenId}`, () =>
        fetchPriceHistory(option.tokenId!),
      )
    : null
  const change = history ? changePpOverDays(history, option.probability, 7) : null
  return {
    kind: 'kpi',
    label: `${which}.º · ${option.label}`,
    valueText: formatNumber(option.probability * 100, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }),
    unit: '%',
    changeText: change == null ? undefined : `${formatPp(change)} · 7d`,
    changeTone: toneFromChange(change == null ? null : Math.round(change * 10) / 10),
    caption: 'Probabilidad de ganar (Polymarket)',
    source: 'Polymarket',
  }
}

export async function resolveMetric(
  metric: OgMetricId,
  kind: OgTileSpec['kind'],
  points = SPARK_DEFAULT,
): Promise<OgTile | null> {
  try {
    switch (metric) {
      case 'dolar-oficial':
        return kind === 'sparkline'
          ? resolveDolarSpark('oficial', 'Dólar oficial', points)
          : resolveDolarKpi('oficial', 'Dólar oficial')
      case 'dolar-blue':
        return kind === 'sparkline'
          ? resolveDolarSpark('blue', 'Dólar blue', points)
          : resolveDolarKpi('blue', 'Dólar blue')
      case 'dolar-mep':
        return kind === 'sparkline'
          ? resolveDolarSpark('bolsa', 'MEP', points)
          : resolveDolarKpi('bolsa', 'MEP')
      case 'dolar-ccl':
        return kind === 'sparkline'
          ? resolveDolarSpark('contadoconliqui', 'CCL', points)
          : resolveDolarKpi('contadoconliqui', 'CCL')
      case 'dolar-vs-oficial':
        return resolveDolarVsOficial(kind === 'dumbbell' ? 'dumbbell' : 'bars')
      case 'riesgo-pais':
        return resolveRiesgo(kind === 'sparkline' ? 'sparkline' : 'kpi', points)
      case 'inflacion-mensual':
        return resolveInflacion(
          'mensual',
          kind === 'sparkline' ? 'sparkline' : 'kpi',
          points,
        )
      case 'inflacion-yoy':
        return resolveInflacion('yoy', kind === 'sparkline' ? 'sparkline' : 'kpi', points)
      case 'reservas':
        return resolveReservas(kind === 'sparkline' ? 'sparkline' : 'kpi', points)
      case 'emae-yoy':
        return resolveEmae('yoy', kind === 'sparkline' ? 'sparkline' : 'kpi', points)
      case 'emae-nivel':
        return resolveEmae('nivel', kind === 'sparkline' ? 'sparkline' : 'kpi', points)
      case 'plazo-fijo-best':
        return resolveAhorro('plazo-fijo')
      case 'billetera-best':
        return resolveAhorro('billetera')
      case 'money-market-best':
        return resolveAhorro('mm')
      case 'letras-best-tem':
        return resolveLetras('best')
      case 'letras-median-tem':
        return resolveLetras('median')
      case 'letras-tem-bars':
        return resolveLetras('bars')
      case 'al30d':
        return resolveBonosUsd(kind === 'dumbbell' ? 'dumbbell' : 'al30d')
      case 'gd30d':
        return resolveBonosUsd('gd30d')
      case 'bono-cer-top':
        return resolveBonoCer(kind === 'bars' ? 'bars' : 'kpi')
      case 'ons-top':
        return resolveQuoteMovers('ons', kind === 'bars' ? 'bars' : 'kpi')
      case 'cedear-top':
        return resolveQuoteMovers('cedears', kind === 'bars' ? 'bars' : 'kpi')
      case 'badlar':
        return resolveMonetario(
          'badlar',
          kind === 'sparkline' ? 'sparkline' : 'kpi',
          points,
        )
      case 'tamar':
        return resolveMonetario(
          'tamar',
          kind === 'sparkline' ? 'sparkline' : 'kpi',
          points,
        )
      case 'uva':
        return resolveMonetario('uva', kind === 'sparkline' ? 'sparkline' : 'kpi', points)
      case 'base-monetaria':
        return resolveMonetario(
          'baseMonetaria',
          kind === 'sparkline' ? 'sparkline' : 'kpi',
          points,
        )
      case 'diputados-total':
        return resolveCongreso('diputados', 'kpi')
      case 'senadores-total':
        return resolveCongreso('senadores', 'kpi')
      case 'bloques-diputados':
        return resolveCongreso('diputados', 'bars')
      case 'bloques-senadores':
        return resolveCongreso('senadores', 'bars')
      case 'fiscal-primario':
        return resolveFiscal(kind === 'sparkline' ? 'sparkline' : 'kpi', points)
      case 'desempleo':
        return resolveSociedad(
          'desempleo',
          kind === 'sparkline' ? 'sparkline' : 'kpi',
          points,
        )
      case 'pobreza':
        return resolveSociedad(
          'pobreza',
          kind === 'sparkline' ? 'sparkline' : 'kpi',
          points,
        )
      case 'poblacion':
        return resolveSociedad(
          'poblacion',
          kind === 'sparkline' ? 'sparkline' : 'kpi',
          points,
        )
      case 'provincias-top':
        return resolveProvincias(kind === 'bars' ? 'bars' : 'kpi')
      case 'delitos-total':
        return resolveDelitosTotal()
      case 'datasets-count':
        return resolveDatasetsCount(kind === 'bars' ? 'bars' : 'kpi')
      case 'elecciones-ganador':
        return resolveElecciones('bars')
      case 'elecciones-candidato-1':
        return resolveElecciones(1)
      case 'elecciones-candidato-2':
        return resolveElecciones(2)
      case 'elecciones-candidato-3':
        return resolveElecciones(3)
      default:
        return null
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.warn(`[og] metric ${metric}: ${message}`)
    return null
  }
}

function datasetNumericSeries(rows: DatasetRow[], chartKeys?: string[]): OgSparkPoint[] {
  const key =
    chartKeys?.find((k) => rows.some((r) => typeof r[k] === 'number')) ??
    (rows.some((r) => typeof r.valor === 'number') ? 'valor' : null)
  if (!key) {
    const numericKey = rows
      .flatMap((r) => Object.keys(r))
      .find((k) => k !== 'fecha' && rows.some((r) => typeof r[k] === 'number'))
    if (!numericKey) return []
    return rows
      .filter(
        (r) =>
          typeof r[numericKey] === 'number' && Number.isFinite(r[numericKey] as number),
      )
      .map((r) => ({ date: String(r.fecha), value: r[numericKey] as number }))
  }
  return rows
    .filter((r) => typeof r[key] === 'number' && Number.isFinite(r[key] as number))
    .map((r) => ({ date: String(r.fecha), value: r[key] as number }))
}

async function resolveDatasetRoute(datasetId: string): Promise<OgTile[]> {
  const dataset = getDataset(datasetId)
  if (!dataset?.chartable) return []
  const rows = await memoFetch(`dataset:${datasetId}`, () => dataset.fetcher())
  if (!rows?.length) return []
  const series = datasetNumericSeries(rows, dataset.chartKeys)
  if (series.length < 2) return []
  const last = series[series.length - 1]!
  const unit = dataset.unit || undefined
  const changeMode = unit?.includes('%') ? 'delta' : 'pct'
  const ch = seriesChange(
    series.map((p) => p.value),
    changeMode,
  )
  const points = sliceSpark(series, 90)
  return [
    {
      kind: 'sparkline',
      label: dataset.name,
      valueText: formatNumber(last.value),
      unit,
      changeText: ch.text,
      changeTone: ch.tone,
      points,
      stroke: ACCENT_SPARK,
      source: dataset.agency,
    },
  ]
}

/** Resolve up to 4 tiles for a route; empty → text-only OG fallback. */
export async function resolveTilesForRoute(route: string): Promise<OgTile[]> {
  const datasetMatch = /^\/datos\/([^/]+)$/.exec(route)
  if (datasetMatch) {
    return resolveDatasetRoute(decodeURIComponent(datasetMatch[1]!))
  }

  const specs = specsForRoute(route)
  if (!specs.length) return []

  const settled = await Promise.all(
    specs.map((spec) =>
      resolveMetric(
        spec.metric,
        spec.kind,
        'points' in spec ? spec.points : SPARK_DEFAULT,
      ),
    ),
  )
  return settled.filter((t): t is OgTile => t != null).slice(0, 4)
}

/** Prefetch shared data used by many pages (optional warm-up). */
export async function warmSharedOgData(): Promise<void> {
  await Promise.all([
    memoFetch('dolares-actual', () => fetchDolaresActual()),
    memoFetch('dolar-casa:oficial', () => fetchDolarCasa('oficial')),
    memoFetch('dolar-casa:blue', () => fetchDolarCasa('blue')),
    memoFetch('dolar-casa:bolsa', () => fetchDolarCasa('bolsa')),
    memoFetch('riesgo-actual', () => fetchRiesgoPaisActual()),
    memoFetch('riesgo-history', () => fetchRiesgoPais()),
    memoFetch('inflacion-mensual', () => fetchInflacionMensual()),
    memoFetch('inflacion-yoy', () => fetchInflacionInteranual()),
    memoFetch('reservas-1y', () => fetchBcraMonetariaRecent(RESERVAS_VARIABLE_ID, 1)),
    memoFetch('delitos-index', () => fetchDelitosDepartamentosIndex()),
    memoFetch('provincias-poblacion', () => fetchProvinciasConPoblacion()),
    memoFetch('diputados', () => fetchDiputados()),
    memoFetch('senadores', () => fetchSenadores()),
  ])
}
