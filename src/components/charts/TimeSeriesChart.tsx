import ReactEChartsCore from 'echarts-for-react/lib/core'
import type { EChartsType } from 'echarts/core'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, resolveCssColor } from '@/lib/chart-theme'
import { formatAxisCompact, formatNumber } from '@/lib/format'
import { personaInitials } from '@/lib/personas'
import {
  initialsMarkerDataUrl,
  loadPortraitMarkerDataUrl,
  PORTRAIT_MARKER_SIZE,
} from '@/lib/portrait-marker'
import { cn } from '@/lib/utils'
import { presidentialBandsMarkArea } from '@/components/charts/presidential-bands'
import { mandatosEnSerie } from '@/features/gobierno/lib/mandatos'
import { usePresidentialPortraits } from '@/hooks/usePresidentialPortraits'
import { usePresidentes } from '@/hooks/gobierno'
import type { MandatoPeriodo } from '@/features/gobierno/lib/mandatos'

export type ChartSeriesType = 'line' | 'area' | 'bar' | 'scatter'

export interface TimeSeriesPoint {
  date: string
  value: number
}

export interface TimeSeriesSeries {
  id: string
  name: string
  type?: ChartSeriesType
  data: TimeSeriesPoint[]
  color?: string
  /** Line stroke width. Default 1.5. */
  lineWidth?: number
  /** Line (and symbol) opacity. Default 1. */
  lineOpacity?: number
  /** Draw point symbols. Default false. */
  showSymbol?: boolean
  /** Symbol size when `showSymbol` is true. Default 4. */
  symbolSize?: number
  /** Draw order; higher values paint on top. */
  z?: number
  /** Stack this series with others that share the same stack id. */
  stack?: string
}

interface TimeSeriesChartProps {
  series: TimeSeriesSeries[]
  className?: string
  height?: number
  showLegend?: boolean
  /** Override axis/tooltip number formatting (e.g. formatMillionScale). */
  formatValue?: (value: number) => string
  /** X axis = union of every series' dates (default: dates of the first series). */
  unionDates?: boolean
  /** Fixed Y axis minimum (default: auto-scaled). */
  yMin?: number
  /** Fixed Y axis maximum (default: auto-scaled). */
  yMax?: number
  /**
   * Y axis scale. Default `value`. `log` requires strictly positive series
   * values (plot a price index if a series starts at 0).
   */
  yScale?: 'value' | 'log'
  /** Optional Y axis title. Default none. */
  yAxisName?: string
  /**
   * Optional Y tick formatter. When omitted, axis ticks use `formatValue`
   * (or the default compact number format).
   */
  yAxisFormatter?: (value: number) => string
  /**
   * Show calendar years on the category x-axis at a density that fits the
   * chart width. Default false: labels stay as the raw date strings.
   */
  xAxisYearLabels?: boolean
  /**
   * Optional portrait URL per series name. When set, a circular marker is
   * drawn at the last non-null point of that line.
   */
  seriesEndImages?: Record<string, string>
  /**
   * Last-value labels to the right of line-end portraits. Defaults to on when
   * `seriesEndImages` is set. Hidden when the chart is narrower than 480px.
   */
  seriesEndValueLabels?: boolean
  /**
   * When true, keep last-value labels on narrow charts if they fit without
   * overflow or overlap; otherwise portraits only. Default false so existing
   * charts keep the 480px cutoff.
   */
  seriesEndValueLabelsFit?: boolean
  /**
   * Nudge nearby line-end portraits apart. Default true. Set false to keep
   * each portrait on its line end.
   */
  seriesEndImageSpread?: boolean
  /**
   * Overlay presidential-term background bands from `/v1/presidentes`.
   * Default false so existing charts stay unchanged.
   */
  presidentialBands?: boolean
  /**
   * Custom axis tooltip HTML. When omitted, the default value tooltip is used.
   * Only series with a numeric value at `date` are passed.
   */
  tooltipFormatter?: (date: string, items: TimeSeriesTooltipItem[]) => string
  /** Fired when a series point or bar is clicked. */
  onSeriesClick?: (seriesId: string, date: string) => void
}

export interface TimeSeriesTooltipItem {
  seriesName: string
  date: string
  value: number
}

const PORTRAIT_X_OFFSET = 14
const PORTRAIT_MIN_GAP = 24
const PORTRAIT_RIGHT_EXTENT = PORTRAIT_X_OFFSET + PORTRAIT_MARKER_SIZE / 2
const PORTRAIT_ONLY_GRID_RIGHT = 36
const END_VALUE_LABEL_MIN_CHART_WIDTH = 480
const END_VALUE_LABEL_FONT_SIZE = 12
const END_VALUE_LABEL_FONT = `700 ${END_VALUE_LABEL_FONT_SIZE}px "IBM Plex Mono", ui-monospace, monospace`
const END_VALUE_LABEL_GAP = 4
const END_VALUE_LABEL_EDGE_PAD = 4

/** Matches the TimeSeriesChart legend option + ECharts plain-legend defaults. */
const LEGEND_ITEM_WIDTH = 10
const LEGEND_ITEM_HEIGHT = 6
const LEGEND_FONT_SIZE = 10
const LEGEND_FONT = `${LEGEND_FONT_SIZE}px "IBM Plex Mono", ui-monospace, monospace`
const LEGEND_PADDING = 5
const LEGEND_ITEM_GAP = 8
const LEGEND_ICON_TEXT_GAP = 5
const LEGEND_SINGLE_ROW_GRID_TOP = 28
/** Clear the y-axis top label, which sits centered on the plot edge. */
const LEGEND_TO_PLOT_GAP = 6

function lastNumericIndex(values: Array<number | null>): number {
  for (let i = values.length - 1; i >= 0; i--) {
    const value = values[i]
    if (value != null && Number.isFinite(value)) return i
  }
  return -1
}

function yAxisRatio(
  value: number,
  yMin: number,
  yMax: number,
  logScale: boolean,
): number {
  if (!logScale) {
    const span = yMax - yMin || 1
    return (value - yMin) / span
  }
  const lo = Math.log(Math.max(yMin, Number.MIN_VALUE))
  const hi = Math.log(Math.max(yMax, yMin * 1.01, Number.MIN_VALUE))
  const span = hi - lo || 1
  return (Math.log(Math.max(value, Number.MIN_VALUE)) - lo) / span
}

/** Vertical pixel nudges so nearby line-end portraits do not stack. */
function portraitYOffsets(
  values: number[],
  yMin: number,
  yMax: number,
  plotHeight: number,
  logScale = false,
): number[] {
  if (values.length === 0) return []
  const items = values.map((value, index) => ({
    index,
    yPx: (1 - yAxisRatio(value, yMin, yMax, logScale)) * plotHeight,
    offset: 0,
  }))
  items.sort((a, b) => a.yPx - b.yPx)
  const half = PORTRAIT_MARKER_SIZE / 2 + 1
  const placed = items.map((item) => item.yPx)
  if (placed.length > 0) {
    const last = placed.length - 1
    placed[last] = Math.min(placed[last]!, plotHeight - half)
    for (let i = last - 1; i >= 0; i--) {
      placed[i] = Math.min(placed[i]!, placed[i + 1]! - PORTRAIT_MIN_GAP)
    }
    placed[0] = Math.max(placed[0]!, half)
    for (let i = 1; i < placed.length; i++) {
      placed[i] = Math.max(placed[i]!, placed[i - 1]! + PORTRAIT_MIN_GAP)
    }
  }
  const offsets = Array.from({ length: values.length }, () => 0)
  for (let i = 0; i < items.length; i++) {
    offsets[items[i]!.index] = placed[i]! - items[i]!.yPx
  }
  return offsets
}

function rectsOverlap(
  a: { left: number; right: number; top: number; bottom: number },
  b: { left: number; right: number; top: number; bottom: number },
  pad = 2,
): boolean {
  return !(
    a.right + pad <= b.left ||
    b.right + pad <= a.left ||
    a.bottom + pad <= b.top ||
    b.bottom + pad <= a.top
  )
}

function categoryCenterX(
  index: number,
  count: number,
  gridLeft: number,
  plotWidth: number,
): number {
  if (count <= 1) return gridLeft + plotWidth / 2
  const band = plotWidth / count
  return gridLeft + band * (index + 0.5)
}

const YEAR_LABEL_STEPS = [1, 2, 5, 10, 20] as const

/** First category index of each year to label, spaced so ticks stay readable. */
function yearAxisShownIndexes(categories: string[], plotWidth: number): Set<number> {
  const firstIndexByYear = new Map<number, number>()
  for (let i = 0; i < categories.length; i++) {
    const year = Number(categories[i]!.slice(0, 4))
    if (!Number.isFinite(year)) continue
    if (!firstIndexByYear.has(year)) firstIndexByYear.set(year, i)
  }
  const years = [...firstIndexByYear.keys()].sort((a, b) => a - b)
  const shown = new Set<number>()
  if (years.length === 0) return shown

  const firstYear = years[0]!
  const lastYear = years[years.length - 1]!
  const minGapPx = plotWidth < 360 ? 40 : 48
  const maxLabels = Math.max(3, Math.floor(Math.max(plotWidth, 1) / minGapPx))

  const countForStep = (step: number) => {
    let count = 0
    for (const year of years) {
      if (year === firstYear || year === lastYear || year % step === 0) count++
    }
    return count
  }

  let step: number = YEAR_LABEL_STEPS[YEAR_LABEL_STEPS.length - 1]!
  for (const candidate of YEAR_LABEL_STEPS) {
    if (countForStep(candidate) <= maxLabels) {
      step = candidate
      break
    }
  }

  for (const year of years) {
    if (year === firstYear || year === lastYear || year % step === 0) {
      const index = firstIndexByYear.get(year)
      if (index != null) shown.add(index)
    }
  }
  return shown
}

function measureLabelWidth(text: string): number {
  const fallback = Math.ceil(text.length * END_VALUE_LABEL_FONT_SIZE * 0.62)
  if (typeof document === 'undefined') return fallback
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return fallback
  ctx.font = END_VALUE_LABEL_FONT
  return Math.ceil(ctx.measureText(text).width)
}

function legendCanvasContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.font = LEGEND_FONT
  return ctx
}

function measureLegendItem(name: string): { width: number; height: number } {
  const fallbackWidth = Math.ceil(name.length * LEGEND_FONT_SIZE * 0.62)
  const ctx = legendCanvasContext()
  const textWidth = ctx ? Math.ceil(ctx.measureText(name).width) : fallbackWidth
  const metrics = ctx?.measureText(name)
  const textHeight = metrics
    ? Math.ceil(metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent)
    : LEGEND_FONT_SIZE
  return {
    width: LEGEND_ITEM_WIDTH + LEGEND_ICON_TEXT_GAP + textWidth,
    height: Math.max(LEGEND_ITEM_HEIGHT, textHeight, LEGEND_FONT_SIZE),
  }
}

/** Simulate ECharts horizontal `box` layout so wrapping matches the rendered legend. */
function estimateLegendHeight(names: string[], chartWidth: number): number {
  if (names.length === 0) return LEGEND_PADDING * 2
  const maxWidth = Math.max(1, chartWidth - LEGEND_PADDING * 2)
  let x = 0
  let y = 0
  let lineMax = 0
  for (let i = 0; i < names.length; i++) {
    const item = measureLegendItem(names[i]!)
    let nextX = x + item.width
    if (x > 0 && nextX > maxWidth) {
      nextX = item.width
      y += lineMax + LEGEND_ITEM_GAP
      lineMax = item.height
    } else {
      lineMax = Math.max(lineMax, item.height)
    }
    x = nextX + LEGEND_ITEM_GAP
  }
  return y + lineMax + LEGEND_PADDING * 2
}

function gridTopForLegendHeight(legendHeight: number): number {
  return Math.max(
    LEGEND_SINGLE_ROW_GRID_TOP,
    Math.ceil(legendHeight + LEGEND_TO_PLOT_GAP),
  )
}

type ZrLegendDisplayable = {
  style?: { text?: unknown }
  getBoundingRect: () => {
    clone: () => {
      applyTransform: (m: number[]) => void
      y: number
      height: number
    }
  }
  getComputedTransform: () => number[] | null | undefined
}

function measureRenderedLegendBottom(
  chart: EChartsType,
  seriesNames: ReadonlySet<string>,
): number | null {
  const list = chart.getZr().storage.getDisplayList(true) as ZrLegendDisplayable[]
  let textBottom = Number.NEGATIVE_INFINITY
  let found = false
  for (const el of list) {
    const text = el.style?.text
    if (typeof text !== 'string' || !seriesNames.has(text)) continue
    const rect = el.getBoundingRect().clone()
    const transform = el.getComputedTransform()
    if (transform) rect.applyTransform(transform)
    textBottom = Math.max(textBottom, rect.y + rect.height)
    found = true
  }
  if (!found) return null
  return textBottom + LEGEND_PADDING
}

function useChartContainerWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    const update = () => {
      const next = Math.round(el.getBoundingClientRect().width)
      setWidth((prev) => (prev === next ? prev : next))
    }
    update()

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }

    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return [ref, width] as const
}

const EMPTY_MANDATOS: MandatoPeriodo[] = []
const EMPTY_PORTRAITS: Record<string, string> = {}

function isDocumentDark(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
}

interface TimeSeriesChartViewProps extends TimeSeriesChartProps {
  mandatos: readonly MandatoPeriodo[]
  portraits: Readonly<Record<string, string>>
}

function TimeSeriesChartWithPresidentialBands(props: TimeSeriesChartProps) {
  const tokens = useChartThemeTokens()
  const presidentes = usePresidentes()
  const dates = useMemo(() => {
    const all = Array.from(new Set(props.series.flatMap((s) => s.data.map((p) => p.date)))).sort()
    return props.unionDates ? all : (props.series[0]?.data.map((p) => p.date) ?? all)
  }, [props.series, props.unionDates])
  const mandatos = useMemo(
    () => mandatosEnSerie(presidentes.data?.list ?? [], dates),
    [presidentes.data, dates],
  )
  const portraitStyle = useMemo(
    () => ({
      ring: tokens.muted,
      fill: tokens.popover,
      text: tokens.foreground,
    }),
    [tokens.muted, tokens.popover, tokens.foreground],
  )
  const portraits = usePresidentialPortraits(mandatos, portraitStyle)
  return <TimeSeriesChartView {...props} mandatos={mandatos} portraits={portraits} />
}

export function TimeSeriesChart(props: TimeSeriesChartProps) {
  if (props.presidentialBands) {
    return <TimeSeriesChartWithPresidentialBands {...props} />
  }
  return (
    <TimeSeriesChartView {...props} mandatos={EMPTY_MANDATOS} portraits={EMPTY_PORTRAITS} />
  )
}

function TimeSeriesChartView({
  series,
  className,
  height = 220,
  showLegend = true,
  formatValue,
  unionDates = false,
  yMin,
  yMax,
  yScale = 'value',
  yAxisName,
  yAxisFormatter,
  xAxisYearLabels = false,
  seriesEndImages,
  seriesEndValueLabels,
  seriesEndValueLabelsFit = false,
  seriesEndImageSpread = true,
  presidentialBands: _presidentialBands = false,
  tooltipFormatter,
  onSeriesClick,
  mandatos,
  portraits,
}: TimeSeriesChartViewProps) {
  const tokens = useChartThemeTokens()
  const [containerRef, containerWidth] = useChartContainerWidth()
  const echartsRef = useRef<ReactEChartsCore>(null)
  const [measuredLegendGridTop, setMeasuredLegendGridTop] = useState(
    LEGEND_SINGLE_ROW_GRID_TOP,
  )
  const [photoSymbols, setPhotoSymbols] = useState<Record<string, string>>({})
  const seriesNames = useMemo(() => series.map((s) => s.name), [series])
  const seriesNameSet = useMemo(() => new Set(seriesNames), [seriesNames])
  const endImageEntries = useMemo(
    () => Object.entries(seriesEndImages ?? {}).filter(([, url]) => Boolean(url)),
    [seriesEndImages],
  )
  const hasEndImages = endImageEntries.length > 0
  const wantsEndValueLabels = hasEndImages && (seriesEndValueLabels ?? true)
  const showEndValueLabels =
    wantsEndValueLabels &&
    (seriesEndValueLabelsFit || containerWidth >= END_VALUE_LABEL_MIN_CHART_WIDTH)
  const estimatedLegendGridTop = useMemo(() => {
    const bandPad = mandatos.length > 0 ? 8 : 0
    if (!showLegend) return (hasEndImages ? 16 : 12) + bandPad
    if (containerWidth <= 0) return LEGEND_SINGLE_ROW_GRID_TOP + bandPad
    return gridTopForLegendHeight(estimateLegendHeight(seriesNames, containerWidth)) + bandPad
  }, [showLegend, hasEndImages, seriesNames, containerWidth, mandatos.length])
  const gridTop = showLegend
    ? Math.max(estimatedLegendGridTop, measuredLegendGridTop)
    : estimatedLegendGridTop

  const palette = useMemo(
    () => [tokens.chart1, tokens.chart2, tokens.chart3, tokens.chart4, tokens.chart5],
    [tokens],
  )

  const seriesColors = useMemo(() => {
    const colors: Record<string, string> = {}
    series.forEach((s, index) => {
      colors[s.name] = resolveCssColor(
        s.color ?? palette[index % palette.length]!,
        palette[0]!,
      )
    })
    return colors
  }, [series, palette])

  const fallbackSymbols = useMemo(() => {
    if (!hasEndImages) return {}
    const next: Record<string, string> = {}
    for (const [name] of endImageEntries) {
      const fallback = initialsMarkerDataUrl(personaInitials(name), {
        ring: seriesColors[name] ?? palette[0]!,
        fill: tokens.popover,
        text: tokens.foreground,
      })
      if (fallback) next[name] = fallback
    }
    return next
  }, [
    hasEndImages,
    endImageEntries,
    seriesColors,
    palette,
    tokens.popover,
    tokens.foreground,
  ])

  useEffect(() => {
    if (!hasEndImages) return

    let cancelled = false
    void Promise.all(
      endImageEntries.map(async ([name, url]) => {
        const ring = seriesColors[name] ?? palette[0]!
        const dataUrl = await loadPortraitMarkerDataUrl(url, ring)
        return { name, dataUrl }
      }),
    ).then((results) => {
      if (cancelled) return
      const next: Record<string, string> = {}
      for (const { name, dataUrl } of results) {
        if (dataUrl) next[name] = dataUrl
      }
      setPhotoSymbols(next)
    })

    return () => {
      cancelled = true
    }
  }, [hasEndImages, endImageEntries, seriesColors, palette])

  const endSymbols = useMemo(() => {
    if (!hasEndImages) return {}
    const merged: Record<string, string> = { ...fallbackSymbols }
    for (const [name] of endImageEntries) {
      const photo = photoSymbols[name]
      if (photo) merged[name] = photo
    }
    return merged
  }, [hasEndImages, fallbackSymbols, photoSymbols, endImageEntries])

  const option = useMemo<EChartsOption>(() => {
    const fmt =
      formatValue ??
      ((n: number) => (Math.abs(n) >= 1000 ? formatAxisCompact(n) : formatNumber(n)))
    const axisFmt = formatValue ?? formatAxisCompact
    const allDates = () =>
      Array.from(new Set(series.flatMap((s) => s.data.map((p) => p.date)))).sort()
    const categories = unionDates
      ? allDates()
      : (series[0]?.data.map((p) => p.date) ?? allDates())

    const gridBottom = hasEndImages ? 44 : 28
    const plotHeight = Math.max(40, height - gridTop - gridBottom)

    const lineEnds = series.map((s) => {
      const values = categories.map((date) => {
        const point = s.data.find((p) => p.date === date)
        return point?.value ?? null
      })
      const last = lastNumericIndex(values)
      return {
        name: s.name,
        values,
        lastIndex: last,
        lastValue: last >= 0 ? (values[last] as number) : null,
      }
    })

    const marked = hasEndImages
      ? lineEnds.filter(
          (end) => end.lastValue != null && Boolean(seriesEndImages?.[end.name]),
        )
      : []
    const markedValues = marked.map((end) => end.lastValue as number)
    const allValues = lineEnds.flatMap((end) =>
      end.values.filter((v): v is number => v != null && Number.isFinite(v)),
    )
    const logScale = yScale === 'log'
    const fallbackMin = logScale ? 1 : 0
    const axisMin = yMin ?? (allValues.length ? Math.min(...allValues) : fallbackMin)
    const dataMax = allValues.length ? Math.max(...allValues) : axisMin + 1
    const axisMax =
      yMax ??
      (dataMax <= axisMin ? axisMin * (logScale ? 10 : 1) + (logScale ? 0 : 1) : dataMax)
    const yOffsets = seriesEndImageSpread
      ? portraitYOffsets(markedValues, axisMin, axisMax, plotHeight, logScale)
      : markedValues.map(() => 0)
    const offsetByName = new Map(marked.map((end, i) => [end.name, yOffsets[i] ?? 0]))
    const endLabelByName = new Map(
      marked.map((end) => [end.name, fmt(end.lastValue as number)]),
    )
    const maxEndLabelWidth = showEndValueLabels
      ? Math.max(0, ...[...endLabelByName.values()].map(measureLabelWidth))
      : 0
    const labelsGridRight = Math.ceil(
      PORTRAIT_RIGHT_EXTENT +
        END_VALUE_LABEL_GAP +
        maxEndLabelWidth +
        END_VALUE_LABEL_EDGE_PAD,
    )
    const gridLeft = yAxisName ? 72 : 52
    let labelsVisible = showEndValueLabels
    let gridRight = !hasEndImages
      ? 12
      : labelsVisible
        ? labelsGridRight
        : PORTRAIT_ONLY_GRID_RIGHT
    let plotWidth = Math.max(0, containerWidth - gridLeft - gridRight)

    if (labelsVisible && seriesEndValueLabelsFit && marked.length > 0) {
      const n = categories.length
      const portraits = marked.map((end, i) => {
        const cx =
          categoryCenterX(end.lastIndex, n, gridLeft, plotWidth) + PORTRAIT_X_OFFSET
        const cy =
          gridTop +
          (1 - yAxisRatio(end.lastValue as number, axisMin, axisMax, logScale)) *
            plotHeight +
          (yOffsets[i] ?? 0)
        const half = PORTRAIT_MARKER_SIZE / 2
        return {
          left: cx - half,
          right: cx + half,
          top: cy - half,
          bottom: cy + half,
          cy,
        }
      })
      const labels = marked.map((end, i) => {
        const text = endLabelByName.get(end.name) ?? ''
        const width = measureLabelWidth(text)
        const portrait = portraits[i]!
        const left = portrait.right + END_VALUE_LABEL_GAP
        const half = END_VALUE_LABEL_FONT_SIZE / 2
        return {
          left,
          right: left + width,
          top: portrait.cy - half,
          bottom: portrait.cy + half,
        }
      })
      const overflow = labels.some(
        (label) => label.right > containerWidth - END_VALUE_LABEL_EDGE_PAD,
      )
      let overlap = false
      for (let i = 0; i < labels.length && !overlap; i++) {
        for (let j = i + 1; j < labels.length; j++) {
          if (rectsOverlap(labels[i]!, labels[j]!)) {
            overlap = true
            break
          }
        }
        for (let j = 0; j < portraits.length && !overlap; j++) {
          if (i === j) continue
          if (rectsOverlap(labels[i]!, portraits[j]!)) overlap = true
        }
      }
      if (overflow || overlap || plotWidth <= 0) {
        labelsVisible = false
        gridRight = hasEndImages ? PORTRAIT_ONLY_GRID_RIGHT : 12
        plotWidth = Math.max(0, containerWidth - gridLeft - gridRight)
      }
    }

    const yearLabelIndexes = xAxisYearLabels
      ? yearAxisShownIndexes(categories, plotWidth)
      : null
    const bandMarkArea =
      mandatos.length > 0
        ? presidentialBandsMarkArea(mandatos, categories, {
            muted: tokens.muted,
            dark: isDocumentDark(),
            portraits,
            plotWidth,
          })
        : undefined

    return {
      animation: false,
      color: palette,
      grid: {
        left: gridLeft,
        right: gridRight,
        top: gridTop,
        bottom: gridBottom,
      },
      legend: showLegend
        ? {
            top: 0,
            left: 0,
            data: seriesNames,
            itemWidth: 10,
            itemHeight: 6,
            textStyle: {
              color: tokens.muted,
              fontSize: 10,
              fontFamily: 'IBM Plex Mono, monospace',
            },
          }
        : undefined,
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 11,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        ...(tooltipFormatter
          ? {
              formatter: (raw: unknown) => {
                const params = Array.isArray(raw) ? raw : [raw]
                const first = params[0] as
                  | { axisValue?: unknown; axisValueLabel?: unknown }
                  | undefined
                const date = String(first?.axisValueLabel ?? first?.axisValue ?? '')
                const items: TimeSeriesTooltipItem[] = []
                for (const entry of params) {
                  const row = entry as {
                    seriesName?: unknown
                    value?: unknown
                  }
                  const n = typeof row.value === 'number' ? row.value : Number(row.value)
                  if (!Number.isFinite(n) || typeof row.seriesName !== 'string') continue
                  if (!row.seriesName) continue
                  items.push({ seriesName: row.seriesName, date, value: n })
                }
                return tooltipFormatter(date, items)
              },
            }
          : {
              valueFormatter: (value: unknown) => {
                const n = typeof value === 'number' ? value : Number(value)
                if (!Number.isFinite(n)) return '—'
                return fmt(n)
              },
            }),
      },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          hideOverlap: true,
          ...(yearLabelIndexes
            ? {
                interval: (index: number) => yearLabelIndexes.has(index),
                formatter: (value: string) => String(value).slice(0, 4),
              }
            : {}),
        },
        axisLine: { lineStyle: { color: tokens.border } },
        axisTick: { show: false },
      },
      yAxis: {
        type: yScale === 'log' ? 'log' : 'value',
        scale: yMin == null && yMax == null,
        min: yMin,
        max: yMax,
        ...(yAxisName
          ? {
              name: yAxisName,
              nameLocation: 'middle' as const,
              nameGap: 42,
              nameTextStyle: {
                color: tokens.muted,
                fontSize: 10,
                fontFamily: 'IBM Plex Mono, monospace',
              },
            }
          : {}),
        splitLine: { lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 } },
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          formatter: (value: number) =>
            yAxisFormatter ? yAxisFormatter(value) : axisFmt(value),
        },
      },
      series: [...series.map((s, index) => {
        const type = s.type ?? 'line'
        const color = seriesColors[s.name] ?? palette[index % palette.length]!
        const values = categories.map((date) => {
          const point = s.data.find((p) => p.date === date)
          return point?.value ?? null
        })
        if (type === 'bar') {
          return {
            id: s.id,
            name: s.name,
            type: 'bar' as const,
            data: values,
            itemStyle: { color },
            barMaxWidth: 18,
            ...(s.stack ? { stack: s.stack } : {}),
          }
        }

        if (type === 'scatter') {
          return {
            id: s.id,
            name: s.name,
            type: 'scatter' as const,
            data: values,
            itemStyle: { color },
            symbolSize: 6,
          }
        }

        const last = lastNumericIndex(values)
        const markerUrl = hasEndImages ? endSymbols[s.name] : undefined
        const endLabel = endLabelByName.get(s.name)
        const markPoint =
          last >= 0 && markerUrl && seriesEndImages?.[s.name]
            ? {
                silent: true,
                symbolKeepAspect: true,
                clip: false,
                label:
                  labelsVisible && endLabel
                    ? {
                        show: true,
                        position: 'right' as const,
                        distance: END_VALUE_LABEL_GAP,
                        formatter: endLabel,
                        color,
                        fontSize: END_VALUE_LABEL_FONT_SIZE,
                        fontWeight: 700,
                        fontFamily: 'IBM Plex Mono, monospace',
                        overflow: 'none' as const,
                      }
                    : { show: false },
                data: [
                  {
                    name: s.name,
                    coord: [last, values[last] as number] as [number, number],
                    symbol: `image://${markerUrl}`,
                    symbolSize: PORTRAIT_MARKER_SIZE,
                    symbolOffset: [PORTRAIT_X_OFFSET, offsetByName.get(s.name) ?? 0] as [
                      number,
                      number,
                    ],
                  },
                ],
              }
            : undefined

        const showSymbol = s.showSymbol ?? false
        const lineOpacity = s.lineOpacity
        return {
          id: s.id,
          name: s.name,
          type: 'line' as const,
          data: values,
          showSymbol,
          symbol: showSymbol ? 'circle' : 'none',
          symbolSize: showSymbol ? (s.symbolSize ?? 4) : 0,
          lineStyle: {
            width: s.lineWidth ?? 1.5,
            color,
            ...(lineOpacity != null ? { opacity: lineOpacity } : {}),
          },
          itemStyle: {
            color,
            ...(lineOpacity != null ? { opacity: lineOpacity } : {}),
          },
          ...(s.z != null ? { z: s.z } : {}),
          areaStyle:
            type === 'area'
              ? {
                  color,
                  opacity: s.stack ? 0.72 : 0.12,
                }
              : undefined,
          ...(s.stack ? { stack: s.stack } : {}),
          markPoint,
        }
      }),
      ...(bandMarkArea
        ? [
            {
              id: '__presidential_bands__',
              name: '',
              type: 'line' as const,
              data: categories.map(() => null),
              silent: true,
              showSymbol: false,
              legendHoverLink: false,
              tooltip: { show: false },
              lineStyle: { width: 0, opacity: 0 },
              markArea: bandMarkArea,
              z: 0,
            },
          ]
        : []),
      ],
    }
  }, [
    series,
    showLegend,
    tokens,
    formatValue,
    unionDates,
    yMin,
    yMax,
    yScale,
    yAxisName,
    yAxisFormatter,
    xAxisYearLabels,
    tooltipFormatter,
    height,
    hasEndImages,
    seriesEndImages,
    seriesColors,
    palette,
    endSymbols,
    showEndValueLabels,
    seriesEndValueLabelsFit,
    seriesEndImageSpread,
    gridTop,
    mandatos,
    portraits,
    containerWidth,
    seriesNames,
  ])

  useEffect(() => {
    const sync = () => {
      const chart = echartsRef.current?.getEchartsInstance()
      if (!chart || chart.isDisposed?.() || !showLegend) return
      const legendBottom = measureRenderedLegendBottom(chart, seriesNameSet)
      if (legendBottom == null) return
      const next = gridTopForLegendHeight(legendBottom)
      setMeasuredLegendGridTop((prev) => (prev === next ? prev : next))
    }
    const raf = window.requestAnimationFrame(sync)
    let cancelled = false
    if (typeof document !== 'undefined' && document.fonts) {
      void document.fonts.ready.then(() => {
        if (!cancelled) sync()
      })
    }
    return () => {
      cancelled = true
      window.cancelAnimationFrame(raf)
    }
  }, [option, containerWidth, height, showLegend, seriesNameSet])

  return (
    <div ref={containerRef} className={cn('w-full', className)} style={{ height }}>
      <ReactEChartsCore
        ref={echartsRef}
        echarts={echarts}
        option={option}
        style={{ height: '100%', width: '100%' }}
        notMerge
        opts={{ renderer: 'canvas' }}
        onEvents={
          onSeriesClick
            ? {
                click: (params: {
                  seriesId?: string
                  seriesName?: string
                  name?: string
                }) => {
                  const match = series.find(
                    (item) =>
                      item.id === params.seriesId || item.name === params.seriesName,
                  )
                  if (!match || !params.name) return
                  onSeriesClick(match.id, params.name)
                },
              }
            : undefined
        }
        onChartReady={(chart) => {
          // Allow native contextmenu to bubble (panel share menu).
          chart.getZr().off('contextmenu')
          if (!showLegend) return
          const legendBottom = measureRenderedLegendBottom(chart, seriesNameSet)
          if (legendBottom == null) return
          const next = gridTopForLegendHeight(legendBottom)
          setMeasuredLegendGridTop((prev) => (prev === next ? prev : next))
        }}
      />
    </div>
  )
}
