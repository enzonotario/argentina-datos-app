import ReactEChartsCore from 'echarts-for-react/lib/core'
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

function lastNumericIndex(values: Array<number | null>): number {
  for (let i = values.length - 1; i >= 0; i--) {
    const value = values[i]
    if (value != null && Number.isFinite(value)) return i
  }
  return -1
}

/** Vertical pixel nudges so nearby line-end portraits do not stack. */
function portraitYOffsets(
  values: number[],
  yMin: number,
  yMax: number,
  plotHeight: number,
): number[] {
  if (values.length === 0) return []
  const span = yMax - yMin || 1
  const items = values.map((value, index) => ({
    index,
    yPx: (1 - (value - yMin) / span) * plotHeight,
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

function measureLabelWidth(text: string): number {
  const fallback = Math.ceil(text.length * END_VALUE_LABEL_FONT_SIZE * 0.62)
  if (typeof document === 'undefined') return fallback
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return fallback
  ctx.font = END_VALUE_LABEL_FONT
  return Math.ceil(ctx.measureText(text).width)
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

export function TimeSeriesChart({
  series,
  className,
  height = 220,
  showLegend = true,
  formatValue,
  unionDates = false,
  yMin,
  seriesEndImages,
  seriesEndValueLabels,
}: TimeSeriesChartProps) {
  const tokens = useChartThemeTokens()
  const [containerRef, containerWidth] = useChartContainerWidth()
  const [photoSymbols, setPhotoSymbols] = useState<Record<string, string>>({})
  const endImageEntries = useMemo(
    () => Object.entries(seriesEndImages ?? {}).filter(([, url]) => Boolean(url)),
    [seriesEndImages],
  )
  const hasEndImages = endImageEntries.length > 0
  const wantsEndValueLabels = hasEndImages && (seriesEndValueLabels ?? true)
  const showEndValueLabels =
    wantsEndValueLabels && containerWidth >= END_VALUE_LABEL_MIN_CHART_WIDTH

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

    const gridTop = showLegend ? 28 : hasEndImages ? 16 : 12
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
    const axisMin = yMin ?? (allValues.length ? Math.min(...allValues) : 0)
    const dataMax = allValues.length ? Math.max(...allValues) : axisMin + 1
    const axisMax = dataMax <= axisMin ? axisMin + 1 : dataMax
    const yOffsets = portraitYOffsets(markedValues, axisMin, axisMax, plotHeight)
    const offsetByName = new Map(marked.map((end, i) => [end.name, yOffsets[i] ?? 0]))
    const endLabelByName = new Map(
      marked.map((end) => [end.name, fmt(end.lastValue as number)]),
    )
    const maxEndLabelWidth = showEndValueLabels
      ? Math.max(0, ...[...endLabelByName.values()].map(measureLabelWidth))
      : 0
    const gridRight = !hasEndImages
      ? 12
      : showEndValueLabels
        ? Math.ceil(
            PORTRAIT_RIGHT_EXTENT +
              END_VALUE_LABEL_GAP +
              maxEndLabelWidth +
              END_VALUE_LABEL_EDGE_PAD,
          )
        : PORTRAIT_ONLY_GRID_RIGHT

    return {
      animation: false,
      color: palette,
      grid: {
        left: 52,
        right: gridRight,
        top: gridTop,
        bottom: gridBottom,
      },
      legend: showLegend
        ? {
            top: 0,
            left: 0,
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
        valueFormatter: (value) => {
          const n = typeof value === 'number' ? value : Number(value)
          if (!Number.isFinite(n)) return '—'
          return fmt(n)
        },
      },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          hideOverlap: true,
        },
        axisLine: { lineStyle: { color: tokens.border } },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        scale: yMin == null,
        min: yMin,
        splitLine: { lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 } },
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          formatter: (value: number) => axisFmt(value),
        },
      },
      series: series.map((s, index) => {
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
                  showEndValueLabels && endLabel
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
                  opacity: 0.12,
                }
              : undefined,
          markPoint,
        }
      }),
    }
  }, [
    series,
    showLegend,
    tokens,
    formatValue,
    unionDates,
    yMin,
    height,
    hasEndImages,
    seriesEndImages,
    seriesColors,
    palette,
    endSymbols,
    showEndValueLabels,
  ])

  return (
    <div ref={containerRef} className={cn('w-full', className)} style={{ height }}>
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        style={{ height: '100%', width: '100%' }}
        notMerge
        opts={{ renderer: 'canvas' }}
        onChartReady={(chart) => {
          // Allow native contextmenu to bubble (panel share menu).
          chart.getZr().off('contextmenu')
        }}
      />
    </div>
  )
}
