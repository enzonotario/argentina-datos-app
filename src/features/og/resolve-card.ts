import { formatDate, formatCompact, formatNumber, formatChange } from '@/lib/format'
import { memoFetch } from '@/features/og/cache'
import { specForRoute } from '@/features/og/og-specs'
import { resolveMetric, resolveTilesForRoute } from '@/features/og/resolve'
import type {
  OgBarItem,
  OgCard,
  OgChangeTone,
  OgKpiBlock,
  OgMapSelector,
  OgMetricId,
  OgMultiSeriesSelector,
  OgPageSpec,
  OgRankingSelector,
  OgResolved,
  OgSeriesLine,
  OgSeriesSelector,
  OgSparkPoint,
  OgTile,
} from '@/features/og/types'
import { getDataset, listDatasets, type DatasetRow } from '@/features/datasets/catalog'
import { lastChange } from '@/features/overview/lib/overview-stats'
import {
  formatMillones,
  latestClosedYear,
  provinceShortName,
} from '@/features/territorio/lib/ejecucion-provincial'
import {
  bestPlazoFijo,
  fetchCuentasRemuneradasArs,
  fetchFciComparatasas,
  fetchPlazoFijo,
  moneyMarketArsFunds,
  toCuentaRemuneradaArsRows,
  toPlazoFijoRows,
} from '@/services/ahorro'
import {
  BCRA_MONETARIA_VARS,
  fetchArgBonds,
  fetchArgCedears,
  fetchArgCorp,
  fetchBcraMonetariaRecent,
  fetchBonosCer,
  fetchDolarCasa,
  fetchDolaresActual,
  fetchLetras,
  filterBonosUsdMep,
  filterCedears,
  filterOns,
  lastDolar,
  mergeDolarHistoryWithLive,
  quoteMovers,
  toLetraRows,
} from '@/services/economia'
import { fetchCer, fetchEjecucionAnio, fetchEjecucionIndex } from '@/services/ejecucion-provincial'
import {
  fetchPresupuestoEjecucion,
  fetchPresupuestoFinalidad,
  fetchPresupuestoProvinciasAnio,
  fetchPresupuestoProvinciasIndex,
} from '@/services/presupuesto'
import {
  finalidadTotal,
  finalidadYear,
  formatShare,
  latestClosedEjecucion,
  latestClosedYearFromList,
  provinceShortName as gastoProvinceShortName,
} from '@/features/gobierno/lib/presupuesto'
import { formatMillionScale } from '@/lib/format'
import { fetchFeriados } from '@/services/feriados'
import { fetchPrestamosPersonales, toPrestamoPersonalRows } from '@/services/finanzas'
import { fetchDepartamentosIndice } from '@/services/geo'
import { fetchConfianzaGobierno } from '@/services/gobierno'
import { fetchRemUltimo, REM_IPC_INDICADOR, remSerie, remValue } from '@/services/rem'
import {
  fetchDelitosDepartamentosAnio,
  fetchDelitosDepartamentosIndex,
  fetchDelitosProvinciasAnio,
  fetchDelitosProvinciasIndex,
} from '@/services/seguridad'
import { buildRanking, fetchProvinciasConPoblacion } from '@/services/territorio'
import type { DolarCasa } from '@/types/economia'

const TEXT: OgCard = { kind: 'text' }

function toneFromChange(value: number | null | undefined, invert = false): OgChangeTone {
  if (value == null || !Number.isFinite(value) || value === 0) return 'flat'
  const up = invert ? value < 0 : value > 0
  return up ? 'up' : 'down'
}

function clipLabel(label: string, max = 26): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label
}

function periodLabel(points: OgSparkPoint[]): string {
  if (points.length < 2) return ''
  const first = formatDate(points[0]!.date)
  const last = formatDate(points[points.length - 1]!.date)
  return `${first} – ${last} · ${points.length} pts`
}

function minMaxText(points: OgSparkPoint[], format: (n: number) => string): {
  minText: string
  maxText: string
} {
  const values = points.map((p) => p.value)
  return {
    minText: format(Math.min(...values)),
    maxText: format(Math.max(...values)),
  }
}

function seriesChange(
  values: number[],
  mode: 'delta' | 'pct' = 'pct',
  invert = false,
): { text?: string; tone: OgChangeTone } {
  const ch = lastChange(values, mode)
  if (ch == null) return { tone: 'flat' }
  if (mode === 'pct') {
    return {
      text: formatChange(ch, { asPercent: true, asRatio: false }),
      tone: toneFromChange(ch, invert),
    }
  }
  return {
    text: formatChange(ch, { asPercent: false }),
    tone: toneFromChange(ch, invert),
  }
}

function kpiFromTile(tile: OgTile): OgKpiBlock | undefined {
  if (tile.kind !== 'kpi' && tile.kind !== 'sparkline') return undefined
  return {
    label: tile.label,
    valueText: tile.valueText,
    unit: tile.unit,
    changeText: tile.changeText,
    changeTone: tile.changeTone,
    changeAbsText: tile.changeAbsText,
    caption: tile.kind === 'kpi' ? tile.caption : undefined,
  }
}

function seriesFromTile(
  tile: OgTile,
  format: (n: number) => string = (n) => formatNumber(n),
): OgCard | null {
  if (tile.kind === 'sparkline' && tile.points.length >= 2) {
    const mm = minMaxText(tile.points, format)
    return {
      kind: 'series',
      kpi: kpiFromTile(tile)!,
      points: tile.points,
      stroke: tile.stroke ?? '#2563eb',
      periodLabel: periodLabel(tile.points),
      ...mm,
    }
  }
  if (tile.kind === 'kpi') {
    return {
      kind: 'ranking',
      kpi: kpiFromTile(tile),
      items: [
        {
          label: tile.label,
          value: 1,
          note: tile.unit ? `${tile.valueText} ${tile.unit}` : tile.valueText,
        },
      ],
      caption: tile.caption,
    }
  }
  return null
}

function rankingFromBars(tile: OgTile, kpi?: OgKpiBlock, caption?: string): OgCard | null {
  if (tile.kind !== 'bars' || !tile.items.length) return null
  return { kind: 'ranking', kpi, items: tile.items, caption: caption ?? tile.label }
}

const SERIES_METRIC: Record<Exclude<OgSeriesSelector, 'confianza-gobierno' | 'rem-ipc' | 'cer' | 'dataset'>, OgMetricId> =
  {
    'inflacion-mensual': 'inflacion-mensual',
    'inflacion-yoy': 'inflacion-yoy',
    'riesgo-pais': 'riesgo-pais',
    reservas: 'reservas',
    'emae-yoy': 'emae-yoy',
    'dolar-oficial': 'dolar-oficial',
    'dolar-blue': 'dolar-blue',
    'fiscal-primario': 'fiscal-primario',
    desempleo: 'desempleo',
    pobreza: 'pobreza',
    poblacion: 'poblacion',
    badlar: 'badlar',
  }

async function resolveSeriesSelector(
  selector: OgSeriesSelector,
  points: number,
  route: string,
): Promise<OgCard | null> {
  if (selector === 'dataset') {
    const id = route.split('/')[2]
    return id ? resolveDatasetSeries(decodeURIComponent(id), points) : null
  }
  if (selector === 'confianza-gobierno') return resolveConfianza(points)
  if (selector === 'rem-ipc') return resolveRemIpc(points)
  if (selector === 'cer') return resolveCer(points)

  const metric = SERIES_METRIC[selector]
  const tile = await resolveMetric(metric, 'sparkline', points)
  if (!tile) return null
  const format =
    selector === 'reservas'
      ? (n: number) => formatNumber(n, { maximumFractionDigits: 0 })
      : selector === 'poblacion' || selector === 'fiscal-primario'
        ? formatCompact
        : (n: number) => formatNumber(n)
  const card = seriesFromTile(tile, format)
  if (
    card?.kind === 'series' &&
    (selector === 'desempleo' || selector === 'pobreza') &&
    card.kpi.changeText &&
    !card.kpi.changeText.includes('pp')
  ) {
    card.kpi.changeText = `${card.kpi.changeText} pp`
  }
  return card
}

async function resolveConfianza(n: number): Promise<OgCard | null> {
  const series = await memoFetch('confianza-gobierno', () => fetchConfianzaGobierno())
  if (!series?.length) return null
  const last = series[series.length - 1]!
  const pts = series.slice(-n).map((p) => ({ date: p.fecha, value: p.valor }))
  if (pts.length < 2) return null
  const ch = seriesChange(
    series.map((p) => p.valor),
    'delta',
  )
  const mm = minMaxText(pts, (v) => formatNumber(v))
  return {
    kind: 'series',
    kpi: {
      label: 'Confianza en el gobierno',
      valueText: formatNumber(last.valor),
      changeText: ch.text,
      changeTone: ch.tone,
    },
    points: pts,
    stroke: '#a855f7',
    periodLabel: periodLabel(pts),
    ...mm,
  }
}

async function resolveRemIpc(n: number): Promise<OgCard | null> {
  const rows = await memoFetch('rem-ultimo', () => fetchRemUltimo())
  if (!rows?.length) return null
  const path = remSerie(rows, REM_IPC_INDICADOR, 'mensual')
  const pts: OgSparkPoint[] = []
  for (const row of path) {
    const value = remValue(row)
    if (value == null) continue
    pts.push({ date: row.periodoDesde || row.fecha || row.periodo, value })
  }
  const sliced = pts.slice(0, Math.max(n, 8))
  if (sliced.length < 2) {
    const latest = path.at(-1)
    const value = latest ? remValue(latest) : null
    if (value == null) return null
    return {
      kind: 'ranking',
      kpi: {
        label: 'REM · IPC mensual',
        valueText: formatNumber(value),
        unit: '%',
      },
      items: [],
    }
  }
  const last = sliced[sliced.length - 1]!
  const mm = minMaxText(sliced, (v) => formatNumber(v))
  return {
    kind: 'series',
    kpi: {
      label: 'Expectativa IPC',
      valueText: formatNumber(last.value),
      unit: '%',
      caption: 'Mediana REM',
    },
    points: sliced,
    stroke: '#d97706',
    periodLabel: `REM · ${periodLabel(sliced)}`,
    ...mm,
  }
}

async function resolveCer(n: number): Promise<OgCard | null> {
  const series = await memoFetch('cer-ad', () => fetchCer())
  if (!series?.length) return null
  const pts = series.slice(-n).map((p) => ({ date: p.fecha, value: p.valor }))
  if (pts.length < 2) return null
  const last = pts[pts.length - 1]!
  const ch = seriesChange(
    series.map((p) => p.valor),
    'pct',
  )
  const mm = minMaxText(pts, (v) => formatNumber(v))
  return {
    kind: 'series',
    kpi: {
      label: 'CER',
      valueText: formatNumber(last.value),
      changeText: ch.text,
      changeTone: ch.tone,
    },
    points: pts,
    stroke: '#0ea5e9',
    periodLabel: periodLabel(pts),
    ...mm,
  }
}

async function dolarPoints(casa: DolarCasa, n: number): Promise<OgSeriesLine | null> {
  const [history, liveAll] = await Promise.all([
    memoFetch(`dolar-casa:${casa}`, () => fetchDolarCasa(casa)),
    memoFetch('dolares-actual', () => fetchDolaresActual()),
  ])
  if (!history) return null
  const live = liveAll?.find((q) => q.casa === casa) ?? null
  const series = mergeDolarHistoryWithLive(history, live)
  const last = lastDolar(series)
  if (!last) return null
  const points = series
    .slice(-n)
    .map((p) => ({ date: p.fechaActualizacion ?? p.fecha, value: p.venta }))
  if (points.length < 2) return null
  const change = lastChange(
    series.map((p) => p.venta),
    'pct',
  )
  const labels: Record<string, string> = {
    oficial: 'Oficial',
    blue: 'Blue',
    bolsa: 'MEP',
    contadoconliqui: 'CCL',
  }
  const strokes: Record<string, string> = {
    oficial: '#2563eb',
    blue: '#d97706',
    bolsa: '#059669',
    contadoconliqui: '#7c3aed',
  }
  return {
    label: labels[casa] ?? casa,
    valueText: formatNumber(last.venta),
    unit: 'ARS',
    changeText:
      change == null ? undefined : formatChange(change, { asPercent: true, asRatio: false }),
    changeTone: toneFromChange(change),
    points,
    stroke: strokes[casa] ?? '#2563eb',
  }
}

async function resolveMultiSeries(
  selector: OgMultiSeriesSelector,
  n: number,
): Promise<OgCard | null> {
  if (selector === 'dolar-casas') {
    const lines = (
      await Promise.all([
        dolarPoints('oficial', n),
        dolarPoints('blue', n),
        dolarPoints('bolsa', n),
      ])
    ).filter((s): s is OgSeriesLine => s != null)
    if (lines.length < 2) return null
    return {
      kind: 'multiSeries',
      series: lines,
      periodLabel: periodLabel(lines[0]!.points),
    }
  }

  if (selector === 'inflacion-dual') {
    const [mensual, yoy] = await Promise.all([
      resolveMetric('inflacion-mensual', 'sparkline', n),
      resolveMetric('inflacion-yoy', 'sparkline', n),
    ])
    const series: OgSeriesLine[] = []
    for (const tile of [mensual, yoy]) {
      if (tile?.kind !== 'sparkline') continue
      series.push({
        label: tile.label,
        valueText: tile.valueText,
        unit: tile.unit,
        changeText: tile.changeText,
        changeTone: tile.changeTone,
        points: tile.points,
        stroke: tile.stroke ?? '#8b5cf6',
      })
    }
    if (!series.length) return null
    if (series.length === 1) {
      return seriesFromTile(mensual?.kind === 'sparkline' ? mensual : yoy!)
    }
    return {
      kind: 'multiSeries',
      kpi: mensual ? kpiFromTile(mensual) : undefined,
      series,
      periodLabel: periodLabel(series[0]!.points),
    }
  }

  const keys = ['badlar', 'tamar', 'depositos30d'] as const
  const lines: OgSeriesLine[] = []
  for (const key of keys) {
    const meta = BCRA_MONETARIA_VARS[key]
    const series = await memoFetch(`bcra:${key}`, () =>
      fetchBcraMonetariaRecent(meta.id, 1),
    )
    if (!series?.length) continue
    const last = series[series.length - 1]!
    const pts = series.slice(-n).map((p) => ({ date: p.fecha, value: p.valor }))
    if (pts.length < 2) continue
    const ch = seriesChange(
      series.map((p) => p.valor),
      'delta',
    )
    lines.push({
      label: meta.shortLabel,
      valueText: formatNumber(last.valor),
      unit: '%',
      changeText: ch.text,
      changeTone: ch.tone,
      points: pts,
      stroke: key === 'badlar' ? '#2563eb' : key === 'tamar' ? '#059669' : '#d97706',
    })
  }
  if (lines.length < 2) return null
  return {
    kind: 'multiSeries',
    series: lines.slice(0, 3),
    periodLabel: periodLabel(lines[0]!.points),
  }
}

async function resolveDelitosRanking(top: number): Promise<OgCard | null> {
  const index = await memoFetch('delitos-index', () => fetchDelitosDepartamentosIndex())
  if (!index) return null
  const [year, names] = await Promise.all([
    memoFetch(`delitos-deptos-${index.ultimoAnio}`, () =>
      fetchDelitosDepartamentosAnio(index.ultimoAnio),
    ),
    memoFetch('geo-deptos-indice', () => fetchDepartamentosIndice()),
  ])
  if (!year) return null
  const byId = new Map((names?.departamentos ?? []).map((d) => [d.id, d]))
  const ranked = [...year.unidades].sort((a, b) => b.total.hechos - a.total.hechos)
  const items: OgBarItem[] = ranked.slice(0, top).map((row) => {
    const meta = byId.get(row.id)
    const label = meta
      ? meta.provinciaNombre && meta.provinciaNombre !== meta.nombre
        ? `${meta.nombre} · ${meta.provinciaNombre}`
        : meta.nombre
      : row.id
    return {
      label: clipLabel(label, 28),
      value: row.total.hechos,
      note: formatNumber(row.total.hechos, { maximumFractionDigits: 0 }),
    }
  })
  if (!items.length) return null

  let changeText: string | undefined
  let changeTone: OgChangeTone = 'flat'
  const prevYear = index.anios.filter((y) => y < index.ultimoAnio).at(-1)
  if (prevYear != null && year.totales) {
    const prev = await memoFetch(`delitos-deptos-${prevYear}`, () =>
      fetchDelitosDepartamentosAnio(prevYear),
    )
    if (prev?.totales?.hechos) {
      const pct = ((year.totales.hechos - prev.totales.hechos) / prev.totales.hechos) * 100
      changeText = formatChange(pct, { asPercent: true, asRatio: false })
      changeTone = toneFromChange(pct, true)
    }
  }

  return {
    kind: 'ranking',
    kpi: {
      label: `Hechos ${year.anio}`,
      valueText: formatCompact(year.totales?.hechos ?? ranked.reduce((a, r) => a + r.total.hechos, 0)),
      unit: 'hechos',
      changeText,
      changeTone,
    },
    items,
    caption: 'Top departamentos · todos los delitos',
  }
}

async function loadGastoNacionalYear() {
  const index = await memoFetch('presupuesto-prov-index', () => fetchPresupuestoProvinciasIndex())
  if (!index?.anios.length) return null
  const years = await Promise.all(
    index.anios.slice(-3).map((anio) =>
      memoFetch(`presupuesto-provs-${anio}`, () => fetchPresupuestoProvinciasAnio(anio)),
    ),
  )
  const loaded = years.filter((year): year is NonNullable<typeof year> => year != null)
  const closed = latestClosedYearFromList(loaded)
  return loaded.find((year) => year.anio === closed) ?? loaded.at(-1) ?? null
}

async function loadFiscalYear() {
  const index = await memoFetch('ejecucion-index', () => fetchEjecucionIndex())
  if (!index?.anios.length) return null
  const years = await Promise.all(
    index.anios.slice(-3).map((anio) =>
      memoFetch(`ejecucion-${anio}`, () => fetchEjecucionAnio(anio)),
    ),
  )
  const loaded = years.filter((y): y is NonNullable<typeof y> => y != null)
  const closed = latestClosedYear(loaded)
  return loaded.find((y) => y.anio === closed) ?? loaded.at(-1) ?? null
}

function fiscalRows(year: NonNullable<Awaited<ReturnType<typeof loadFiscalYear>>>) {
  return year.provincias
    .filter((p) => p.resultadoFinanciero != null && Number.isFinite(p.resultadoFinanciero))
    .map((p) => ({
      id: p.id,
      nombre: provinceShortName(p.id, p.nombre),
      value: p.resultadoFinanciero!,
    }))
}

async function resolveFiscalRanking(): Promise<OgCard | null> {
  const year = await loadFiscalYear()
  if (!year) return null
  const rows = fiscalRows(year).sort((a, b) => b.value - a.value)
  if (rows.length < 2) return null
  const surplus = rows.filter((r) => r.value > 0).slice(0, 3)
  const deficit = [...rows].reverse().filter((r) => r.value < 0).slice(0, 3)
  const items: OgBarItem[] = [
    ...surplus.map((r) => ({
      label: r.nombre,
      value: r.value,
      note: formatMillones(r.value),
      group: 'Superávit',
      highlight: true,
    })),
    ...deficit.map((r) => ({
      label: r.nombre,
      value: r.value,
      note: formatMillones(r.value),
      group: 'Déficit',
    })),
  ]
  const best = surplus[0] ?? rows[0]!
  return {
    kind: 'ranking',
    kpi: {
      label: `Resultado financiero ${year.anio}`,
      valueText: formatMillones(best.value),
      caption: best.nombre,
    },
    items,
    caption: 'Top 3 superávit · top 3 déficit · millones de pesos',
  }
}

async function resolveProvinciasRanking(top: number): Promise<OgCard | null> {
  const rows = await memoFetch('provincias-poblacion', () => fetchProvinciasConPoblacion())
  if (!rows) return null
  const ranking = buildRanking(rows).filter((r) => r.poblacion != null)
  if (!ranking.length) return null
  const topRow = ranking[0]!
  return {
    kind: 'ranking',
    kpi: {
      label: topRow.nombre,
      valueText: formatCompact(topRow.poblacion!),
      unit: 'hab.',
    },
    items: ranking.slice(0, top).map((r) => ({
      label: provinceShortName(r.id, r.nombre),
      value: r.poblacion!,
      note: formatCompact(r.poblacion!),
    })),
    caption: 'Población provincial',
  }
}

async function resolveRankingSelector(
  selector: OgRankingSelector,
  top: number,
  route: string,
): Promise<OgCard | null> {
  switch (selector) {
    case 'delitos-departamentos':
      return resolveDelitosRanking(top)
    case 'fiscal-surplus-deficit':
      return resolveFiscalRanking()
    case 'provincias-poblacion':
      return resolveProvinciasRanking(top)
    case 'bloques-diputados': {
      const tile = await resolveMetric('bloques-diputados', 'bars')
      const kpiTile = await resolveMetric('diputados-total', 'kpi')
      return tile ? rankingFromBars(tile, kpiTile ? kpiFromTile(kpiTile) : undefined) : null
    }
    case 'bloques-senadores': {
      const tile = await resolveMetric('bloques-senadores', 'bars')
      const kpiTile = await resolveMetric('senadores-total', 'kpi')
      return tile ? rankingFromBars(tile, kpiTile ? kpiFromTile(kpiTile) : undefined) : null
    }
    case 'elecciones': {
      const tile = await resolveMetric('elecciones-ganador', 'bars')
      return tile ? rankingFromBars(tile) : null
    }
    case 'letras-tem': {
      const raw = await memoFetch('letras', () => fetchLetras())
      if (!raw) return null
      const rows = toLetraRows(raw).sort((a, b) => b.temPorcentaje - a.temPorcentaje)
      if (!rows.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: `Mejor TEM · ${rows[0]!.ticker}`,
          valueText: formatNumber(rows[0]!.temPorcentaje),
          unit: '%',
        },
        items: rows.slice(0, top).map((r) => ({
          label: r.ticker,
          value: r.temPorcentaje,
          note: `${formatNumber(r.temPorcentaje)}%`,
        })),
        caption: 'Letras · TEM',
      }
    }
    case 'bonos-cer-tir': {
      const data = await memoFetch('bonos-cer', () => fetchBonosCer())
      if (!data?.bonos.length) return null
      const rows = [...data.bonos]
        .filter((b) => Number.isFinite(b.tirPorcentaje))
        .sort((a, b) => b.tirPorcentaje - a.tirPorcentaje)
      if (!rows.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: `CER · ${rows[0]!.ticker}`,
          valueText: formatNumber(rows[0]!.tirPorcentaje),
          unit: '% TIR',
        },
        items: rows.slice(0, top).map((b) => ({
          label: b.ticker,
          value: b.tirPorcentaje,
          note: `${formatNumber(b.tirPorcentaje)}%`,
        })),
        caption: 'Bonos CER · TIR',
      }
    }
    case 'ons-movers': {
      const raw = await memoFetch('arg-corp', () => fetchArgCorp())
      if (!raw) return null
      const movers = quoteMovers(filterOns(raw, 'D'), top).gainers
      if (!movers.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: `ON · ${movers[0]!.symbol}`,
          valueText: formatNumber(movers[0]!.c),
          changeText: formatChange(movers[0]!.pct_change, { asPercent: true, asRatio: false }),
          changeTone: toneFromChange(movers[0]!.pct_change),
        },
        items: movers.map((m) => ({
          label: m.symbol,
          value: m.pct_change,
          note: `${formatNumber(m.pct_change)}%`,
        })),
        caption: 'ONs · mayores subas del día',
      }
    }
    case 'cedears-movers': {
      const raw = await memoFetch('arg-cedears', () => fetchArgCedears())
      if (!raw) return null
      const movers = quoteMovers(filterCedears(raw, 'ARS'), top).gainers
      if (!movers.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: `CEDEAR · ${movers[0]!.symbol}`,
          valueText: formatNumber(movers[0]!.c),
          changeText: formatChange(movers[0]!.pct_change, { asPercent: true, asRatio: false }),
          changeTone: toneFromChange(movers[0]!.pct_change),
        },
        items: movers.map((m) => ({
          label: m.symbol,
          value: Math.abs(m.pct_change),
          note: `${formatNumber(m.pct_change)}%`,
        })),
        caption: 'CEDEARs · mayores subas del día',
      }
    }
    case 'bonos-usd': {
      const quotes = await memoFetch('arg-bonds', () => fetchArgBonds())
      if (!quotes) return null
      const rows = filterBonosUsdMep(quotes).sort((a, b) => b.last - a.last)
      if (!rows.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: rows[0]!.ticker,
          valueText: formatNumber(rows[0]!.last),
          unit: 'USD',
          changeText: formatChange(rows[0]!.pctChange, { asPercent: true, asRatio: false }),
          changeTone: toneFromChange(rows[0]!.pctChange),
        },
        items: rows.slice(0, top).map((b) => ({
          label: b.ticker,
          value: b.last,
          note: formatNumber(b.last),
        })),
        caption: 'Bonos USD · precio MEP',
      }
    }
    case 'ahorro-tasas': {
      const [pf, cuentas, fci] = await Promise.all([
        memoFetch('plazo-fijo', () => fetchPlazoFijo()),
        memoFetch('cuentas-remuneradas-ars', () => fetchCuentasRemuneradasArs()),
        memoFetch('fci-comparatasas', () => fetchFciComparatasas()),
      ])
      const items: OgBarItem[] = []
      if (pf) {
        const rows = toPlazoFijoRows(pf)
          .map((r) => ({ label: r.entidad, value: r.tnaClientes ?? r.tnaBest }))
          .filter((r): r is { label: string; value: number } => r.value != null)
          .sort((a, b) => b.value - a.value)
        for (const row of rows.slice(0, 2)) {
          items.push({
            label: clipLabel(`PF · ${row.label}`, 22),
            value: row.value,
            note: `${formatNumber(row.value)}%`,
          })
        }
      }
      if (cuentas) {
        const rows = toCuentaRemuneradaArsRows(cuentas).sort((a, b) => b.tnaPercent - a.tnaPercent)
        for (const row of rows.slice(0, 2)) {
          items.push({
            label: clipLabel(row.nombre, 22),
            value: row.tnaPercent,
            note: `${formatNumber(row.tnaPercent)}%`,
          })
        }
      }
      if (fci) {
        const best = moneyMarketArsFunds(fci)
          .map((f) => ({ nombre: f.nombre, tna: f.rendimientos?.tnaEstimada ?? null }))
          .filter((f): f is { nombre: string; tna: number } => f.tna != null)
          .sort((a, b) => b.tna - a.tna)[0]
        if (best) {
          items.push({
            label: clipLabel(`MM · ${best.nombre}`, 22),
            value: best.tna,
            note: `${formatNumber(best.tna)}%`,
          })
        }
      }
      if (!items.length) return null
      const bestPf = pf ? bestPlazoFijo(toPlazoFijoRows(pf)) : null
      const tna = bestPf?.tnaClientes ?? bestPf?.tnaBest
      return {
        kind: 'ranking',
        kpi:
          tna != null
            ? { label: 'Mejor plazo fijo', valueText: formatNumber(tna), unit: '% TNA' }
            : undefined,
        items: items.slice(0, top),
        caption: 'Mejores tasas publicadas · TNA',
      }
    }
    case 'creditos-tna': {
      const raw = await memoFetch('prestamos-personales', () => fetchPrestamosPersonales())
      if (!raw) return null
      const rows = toPrestamoPersonalRows(raw).filter((r) => r.tnaPercent != null)
      if (!rows.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: rows[0]!.entidad,
          valueText: formatNumber(rows[0]!.tnaPercent!),
          unit: '% TNA',
        },
        items: rows.slice(0, top).map((r) => ({
          label: clipLabel(r.entidad, 22),
          value: r.tnaPercent!,
          note: `${formatNumber(r.tnaPercent!)}%`,
        })),
        caption: 'Préstamos personales · menor TNA',
      }
    }
    case 'fci-tna': {
      const fci = await memoFetch('fci-comparatasas', () => fetchFciComparatasas())
      if (!fci) return null
      const rows = moneyMarketArsFunds(fci)
        .map((f) => ({ nombre: f.nombre, tna: f.rendimientos?.tnaEstimada ?? null }))
        .filter((f): f is { nombre: string; tna: number } => f.tna != null)
        .sort((a, b) => b.tna - a.tna)
      if (!rows.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: 'Mejor money market',
          valueText: formatNumber(rows[0]!.tna),
          unit: '% TNA',
        },
        items: rows.slice(0, top).map((r) => ({
          label: clipLabel(r.nombre, 24),
          value: r.tna,
          note: `${formatNumber(r.tna)}%`,
        })),
        caption: 'FCI money market · TNA estimada',
      }
    }
    case 'datasets-count': {
      const datasets = listDatasets()
      const counts = new Map<string, number>()
      for (const d of datasets) counts.set(d.category, (counts.get(d.category) ?? 0) + 1)
      return {
        kind: 'ranking',
        kpi: {
          label: 'Datasets',
          valueText: formatNumber(datasets.length, { maximumFractionDigits: 0 }),
        },
        items: [...counts.entries()].map(([label, value]) => ({
          label,
          value,
          note: String(value),
        })),
        caption: 'Catálogo por categoría',
      }
    }
    case 'feriados': {
      const year = new Date().getFullYear()
      const items = await memoFetch(`feriados-${year}`, () => fetchFeriados(year))
      if (!items?.length) return null
      const today = new Date().toISOString().slice(0, 10)
      const upcoming = items.filter((f) => f.fecha >= today).slice(0, top)
      const shown = upcoming.length ? upcoming : items.slice(0, top)
      return {
        kind: 'ranking',
        kpi: {
          label: upcoming.length ? 'Próximo feriado' : `Feriados ${year}`,
          valueText: formatDate(shown[0]!.fecha, 'dd/MM'),
          caption: shown[0]!.nombre,
        },
        items: shown.map((f, i) => ({
          label: clipLabel(f.nombre, 26),
          value: shown.length - i,
          note: formatDate(f.fecha, 'dd/MM'),
        })),
        caption: `Calendario ${year}`,
      }
    }
    case 'presupuesto-finalidades': {
      const [ejecucion, finalidad] = await Promise.all([
        memoFetch('presupuesto-ejecucion', () => fetchPresupuestoEjecucion()),
        memoFetch('presupuesto-finalidad', () => fetchPresupuestoFinalidad()),
      ])
      const closed = latestClosedEjecucion(ejecucion ?? undefined)
      if (!finalidad || !closed) return null
      const year = finalidadYear(finalidad, closed.anio)
      if (!year) return null
      const total = finalidadTotal(year)
      if (total == null || total <= 0) return null
      const ranked = [...year.finalidades].sort((a, b) => b.devengado - a.devengado)
      const items = ranked.slice(0, top).map((item) => ({
        label: item.nombre,
        value: (item.devengado / total) * 100,
        note: formatShare((item.devengado / total) * 100),
      }))
      if (items.length === 0) return null
      const social = ranked.find((item) => item.id === 3)
      return {
        kind: 'ranking',
        kpi: {
          label: `Devengado ${closed.anio}`,
          valueText: formatMillionScale(closed.creditoDevengado),
          caption:
            social != null
              ? `Servicios sociales ${formatShare((social.devengado / total) * 100)}`
              : undefined,
        },
        items,
        caption: `Participación del gasto por finalidad · ${closed.anio}`,
      }
    }
    case 'gasto-nacional-provincias': {
      const year = await loadGastoNacionalYear()
      if (!year) return null
      const ranked = [...year.provincias].sort((a, b) => b.devengado - a.devengado)
      const items = ranked.slice(0, top).map((row) => ({
        label: gastoProvinceShortName(row.id, row.nombre),
        value: row.devengado,
        note: formatMillionScale(row.devengado),
      }))
      if (items.length === 0) return null
      const topRow = ranked[0]
      return {
        kind: 'ranking',
        kpi: topRow
          ? {
              label: gastoProvinceShortName(topRow.id, topRow.nombre),
              valueText: formatMillionScale(topRow.devengado),
              caption: `Devengado ${year.anio}`,
            }
          : undefined,
        items,
        caption: `Devengado ${year.anio} · millones de pesos`,
      }
    }
    case 'dataset': {
      const id = route.split('/')[2]
      return id ? resolveDatasetRanking(decodeURIComponent(id), top) : null
    }
    default:
      return null
  }
}

async function resolveMapSelector(selector: OgMapSelector): Promise<OgCard | null> {
  if (selector === 'provincias-poblacion') {
    const ranking = await resolveProvinciasRanking(5)
    const rows = await memoFetch('provincias-poblacion', () => fetchProvinciasConPoblacion())
    if (!ranking || ranking.kind !== 'ranking' || !rows) return ranking
    return {
      kind: 'map',
      kpi: ranking.kpi,
      items: ranking.items,
      caption: ranking.caption,
      palette: 'blues',
      regions: rows.map((r) => ({ id: r.id, value: r.poblacion })),
    }
  }

  if (selector === 'fiscal-resultado') {
    const ranking = await resolveFiscalRanking()
    const year = await loadFiscalYear()
    if (!ranking || ranking.kind !== 'ranking' || !year) return ranking
    return {
      kind: 'map',
      kpi: ranking.kpi,
      items: ranking.items,
      caption: ranking.caption,
      palette: 'deficitSurplus',
      regions: year.provincias.map((p) => ({
        id: p.id,
        value: p.resultadoFinanciero,
      })),
    }
  }

  if (selector === 'gasto-nacional') {
    const year = await loadGastoNacionalYear()
    const ranking = await resolveRankingSelector(
      'gasto-nacional-provincias',
      5,
      '/territorio/mapa-gasto',
    )
    if (!year) return ranking
    const regions = year.provincias
      .filter((row) => Number.isFinite(row.devengado))
      .map((row) => ({ id: row.id, value: row.devengado }))
    if (regions.length === 0) return ranking
    return {
      kind: 'map',
      kpi: ranking?.kind === 'ranking' ? ranking.kpi : undefined,
      items: ranking?.kind === 'ranking' ? ranking.items : [],
      caption: ranking?.kind === 'ranking' ? ranking.caption : `Devengado ${year.anio}`,
      palette: 'blues',
      regions,
    }
  }

  const index = await memoFetch('delitos-prov-index', () => fetchDelitosProvinciasIndex())
  if (!index) return resolveDelitosRanking(5)
  const year = await memoFetch(`delitos-provs-${index.ultimoAnio}`, () =>
    fetchDelitosProvinciasAnio(index.ultimoAnio),
  )
  if (!year) return resolveDelitosRanking(5)
  const ranked = [...year.unidades].sort((a, b) => b.total.hechos - a.total.hechos)
  const names = await memoFetch('provincias-poblacion', () => fetchProvinciasConPoblacion())
  const nameById = new Map((names ?? []).map((p) => [p.id, p.nombre]))
  return {
    kind: 'map',
    kpi: {
      label: `Hechos ${year.anio}`,
      valueText: formatCompact(year.totales?.hechos ?? 0),
      unit: 'hechos',
    },
    palette: 'greenToRed',
    regions: year.unidades.map((u) => ({ id: u.id, value: u.total.hechos })),
    items: ranked.slice(0, 5).map((row) => ({
      label: provinceShortName(row.id, nameById.get(row.id) ?? row.id),
      value: row.total.hechos,
      note: formatNumber(row.total.hechos, { maximumFractionDigits: 0 }),
    })),
    caption: 'Hechos por provincia',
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

function rowLabel(row: DatasetRow): string {
  for (const key of ['nombre', 'ticker', 'symbol', 'entidad', 'casa', 'proveedor', 'bloque', 'id']) {
    const value = row[key]
    if (typeof value === 'string' && value.trim()) return value
  }
  return String(row.fecha)
}

async function resolveDatasetSeries(datasetId: string, n: number): Promise<OgCard | null> {
  const dataset = getDataset(datasetId)
  if (!dataset?.chartable) return null
  const rows = await memoFetch(`dataset:${datasetId}`, () => dataset.fetcher())
  if (!rows?.length) return null
  const series = datasetNumericSeries(rows, dataset.chartKeys)
  if (series.length < 2) return null
  const last = series[series.length - 1]!
  const unit = dataset.unit || undefined
  const changeMode = unit?.includes('%') ? 'delta' : 'pct'
  const ch = seriesChange(
    series.map((p) => p.value),
    changeMode,
  )
  const points = series.slice(-n)
  const format =
    dataset.unit === 'hab.' || Math.abs(last.value) >= 10000
      ? formatCompact
      : (v: number) => formatNumber(v)
  const mm = minMaxText(points, format)
  const changeText =
    ch.text && unit?.includes('%') && changeMode === 'delta' ? `${ch.text} pp` : ch.text
  return {
    kind: 'series',
    kpi: {
      label: dataset.name,
      valueText: format(last.value),
      unit,
      changeText,
      changeTone: ch.tone,
    },
    points,
    stroke: '#2563eb',
    periodLabel: periodLabel(points),
    ...mm,
  }
}

async function resolveDatasetRanking(datasetId: string, top: number): Promise<OgCard | null> {
  const dataset = getDataset(datasetId)
  if (!dataset) return null
  const rows = await memoFetch(`dataset:${datasetId}`, () => dataset.fetcher())
  if (!rows?.length) return null
  const numericKey =
    dataset.chartKeys?.find((k) => rows.some((r) => typeof r[k] === 'number')) ??
    rows
      .flatMap((r) => Object.keys(r))
      .find((k) => k !== 'fecha' && rows.some((r) => typeof r[k] === 'number'))
  if (!numericKey) return null
  const ranked = rows
    .filter((r) => typeof r[numericKey] === 'number' && Number.isFinite(r[numericKey] as number))
    .sort((a, b) => (b[numericKey] as number) - (a[numericKey] as number))
  if (!ranked.length) return null
  const items = ranked.slice(0, top).map((r) => {
    const value = r[numericKey] as number
    return {
      label: clipLabel(rowLabel(r), 24),
      value: Math.abs(value) || 0.0001,
      note: formatNumber(value),
    }
  })
  return {
    kind: 'ranking',
    kpi: {
      label: dataset.name,
      valueText: formatNumber(ranked[0]![numericKey] as number),
      unit: dataset.unit || undefined,
    },
    items,
    caption: dataset.description,
  }
}

async function resolveDatasetRoute(route: string): Promise<OgCard> {
  const id = decodeURIComponent(route.slice('/datos/'.length))
  const dataset = getDataset(id)
  if (!dataset) return TEXT
  if (dataset.chartable) {
    return (await resolveDatasetSeries(id, 90)) ?? TEXT
  }
  return (await resolveDatasetRanking(id, 5)) ?? TEXT
}

async function resolveSpec(route: string, spec: OgPageSpec): Promise<OgCard | null> {
  switch (spec.kind) {
    case 'text':
      return TEXT
    case 'series':
      return resolveSeriesSelector(spec.selector, spec.points ?? 60, route)
    case 'ranking':
      return resolveRankingSelector(spec.selector, spec.top ?? 5, route)
    case 'multiSeries':
      return resolveMultiSeries(spec.selector, spec.points ?? 60)
    case 'map':
      return resolveMapSelector(spec.selector)
    case 'tiles': {
      const tiles = await resolveTilesForRoute(route)
      return tiles.length ? { kind: 'tiles', tiles } : TEXT
    }
  }
}

function specKindOf(route: string, spec: OgPageSpec | null): OgResolved['specKind'] {
  if (spec) return spec.kind
  if (route.startsWith('/datos/')) return 'series'
  return 'text'
}

/** Resolve a page card; any failure falls back to the text layout. */
export async function resolveOgForRoute(route: string): Promise<OgResolved> {
  try {
    if (/^\/datos\/[^/]+$/.test(route) && !specForRoute(route)) {
      const card = await resolveDatasetRoute(route)
      return { specKind: card.kind === 'text' ? 'text' : card.kind, card }
    }
    const spec = specForRoute(route) ?? { kind: 'text' as const }
    const card = (await resolveSpec(route, spec)) ?? TEXT
    return {
      specKind: card.kind === 'text' ? 'text' : specKindOf(route, spec),
      card,
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.warn(`[og] route ${route}: ${message}`)
    return { specKind: 'text', card: TEXT }
  }
}
