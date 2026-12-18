import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useEffect, useMemo, useRef, useState } from 'react'
import echarts, { type EChartsHeatmapOption } from '@/lib/echarts-heatmap'
import { readThemeColor, useChartThemeTokens } from '@/lib/chart-theme'
import { escapeHtml, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

export interface CountHeatmapCell {
  x: string
  y: string
  value: number
}

interface CountHeatmapProps {
  /** Column labels (top axis). */
  xLabels: string[]
  /** Row labels, rendered top to bottom. */
  yLabels: string[]
  cells: CountHeatmapCell[]
  /** Base (full-intensity) color per cell. Defaults to the theme's chart-1. */
  colorFor?: (cell: CountHeatmapCell) => string
  /** Value that maps to full intensity. Defaults to the max cell value. */
  maxFor?: (cell: CountHeatmapCell) => number
  /** Tooltip HTML for a cell. */
  tooltipFor?: (cell: CountHeatmapCell) => string
  rowHeight?: number
  yLabelWidth?: number
  className?: string
}

const FONT = 'IBM Plex Mono, monospace'
/** Lowest intensity for a non-zero cell, so a single member stays visible. */
const MIN_INTENSITY = 0.18
/** Approx. glyph width of 9px IBM Plex Mono. */
const CHAR_W = 5.6
const LINE_H = 11
const MAX_LABEL_LINES = 3
/** Below this column width, column labels rotate instead of wrapping. */
const MIN_WRAP_COL = 52
const ROTATED_LABEL_W = 90

interface ColumnLabelLayout {
  rotate: number
  width: number
  /** Max characters per line when wrapping (0 = no wrap). */
  wrapChars: number
  lines: number
  topMargin: number
}

/** Greedy word wrap at spaces; long words and extra lines end in "…". */
function wrapLabel(label: string, maxChars: number, maxLines: number): string {
  const clip = (text: string) =>
    text.length > maxChars ? `${text.slice(0, Math.max(1, maxChars - 1))}…` : text
  const lines: string[] = []
  let current = ''
  for (const word of label.split(/\s+/).filter(Boolean)) {
    const next = current ? `${current} ${word}` : word
    if (next.length <= maxChars || !current) {
      current = next
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  const kept = lines.slice(0, maxLines).map(clip)
  if (lines.length > maxLines) {
    const last = kept[maxLines - 1] ?? ''
    kept[maxLines - 1] = last.endsWith('…') ? last : `${clip(last).slice(0, maxChars - 1)}…`
  }
  return kept.join('\n')
}

function columnLabelLayout(labels: string[], colWidth: number): ColumnLabelLayout {
  if (colWidth >= MIN_WRAP_COL) {
    const width = Math.floor(colWidth - 6)
    const wrapChars = Math.max(4, Math.floor(width / CHAR_W))
    const lines = labels.reduce(
      (mx, l) => Math.max(mx, wrapLabel(l, wrapChars, MAX_LABEL_LINES).split('\n').length),
      1,
    )
    return { rotate: 0, width, wrapChars, lines, topMargin: lines * LINE_H + 10 }
  }
  return {
    rotate: 45,
    width: ROTATED_LABEL_W,
    wrapChars: 0,
    lines: 1,
    topMargin: Math.round(Math.SQRT1_2 * ROTATED_LABEL_W) + 14,
  }
}

/** Track an element's content width (0 until measured). */
function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.round(entry.contentRect.width))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/** Relative luminance (0..1) of an rgb()/hex color. */
function luminance(color: string): number {
  const [r = 0, g = 0, b = 0] = echarts.color.parse(color)
  const lin = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/**
 * Category × category count heatmap. Cell color is mixed from the panel
 * surface to a base color by value / max, so it reads in light and dark.
 * Zero cells are left empty.
 */
export function CountHeatmap({
  xLabels,
  yLabels,
  cells,
  colorFor,
  maxFor,
  tooltipFor,
  rowHeight = 20,
  yLabelWidth = 112,
  className,
}: CountHeatmapProps) {
  const tokens = useChartThemeTokens()
  const [wrapperRef, wrapperWidth] = useElementWidth<HTMLDivElement>()
  const plotWidth = Math.max(0, (wrapperWidth || 600) - yLabelWidth - 16)
  const labelLayout = useMemo(
    () => columnLabelLayout(xLabels, xLabels.length ? plotWidth / xLabels.length : plotWidth),
    [plotWidth, xLabels],
  )
  const topMargin = labelLayout.topMargin
  const height = topMargin + yLabels.length * rowHeight + 8

  const option = useMemo<EChartsHeatmapOption>(() => {
    // tick dependency: re-read the surface when the theme flips.
    void tokens.tick
    const surface = readThemeColor('--panel', '#ffffff')
    const globalMax = cells.reduce((mx, c) => Math.max(mx, c.value), 0) || 1
    const xIndex = new Map(xLabels.map((l, i) => [l, i]))
    const yIndex = new Map(yLabels.map((l, i) => [l, i]))

    const data = cells
      .filter((c) => c.value > 0 && xIndex.has(c.x) && yIndex.has(c.y))
      .map((c) => {
        const base = colorFor?.(c) ?? tokens.chart1
        const max = maxFor?.(c) || globalMax
        const t = MIN_INTENSITY + (1 - MIN_INTENSITY) * Math.min(1, c.value / max)
        const fill = echarts.color.lerp(t, [surface, base])
        const text = luminance(fill) > 0.4 ? '#111111' : '#ffffff'
        return {
          value: [xIndex.get(c.x)!, yIndex.get(c.y)!, c.value],
          cell: c,
          itemStyle: { color: fill },
          label: { color: text },
        }
      })

    return {
      animation: false,
      grid: { left: yLabelWidth + 8, right: 8, top: topMargin, bottom: 8 },
      // Required by ECharts for heatmaps. Opacity-only so per-item colors win.
      visualMap: {
        show: false,
        type: 'continuous',
        dimension: 2,
        min: 0,
        max: Math.max(1, globalMax),
        inRange: { opacity: [1, 1] },
        outOfRange: { opacity: [1, 1] },
      },
      tooltip: {
        trigger: 'item',
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: { color: tokens.foreground, fontSize: 11, fontFamily: FONT },
        formatter: (params: unknown) => {
          const p = params as { data?: { cell?: CountHeatmapCell } }
          const cell = p.data?.cell
          if (!cell) return ''
          if (tooltipFor) return tooltipFor(cell)
          return `${escapeHtml(cell.y)} · ${escapeHtml(cell.x)}<br/><b>${formatNumber(cell.value, { maximumFractionDigits: 0 })}</b>`
        },
      },
      xAxis: {
        type: 'category',
        data: xLabels,
        position: 'top',
        splitArea: { show: false },
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: tokens.muted,
          fontSize: 9,
          fontFamily: FONT,
          interval: 0,
          rotate: labelLayout.rotate,
          width: labelLayout.width,
          overflow: 'truncate',
          lineHeight: LINE_H,
          formatter: (value: string) =>
            labelLayout.wrapChars
              ? wrapLabel(value, labelLayout.wrapChars, MAX_LABEL_LINES)
              : value,
        },
      },
      yAxis: {
        type: 'category',
        data: yLabels,
        inverse: true,
        splitArea: { show: false },
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: tokens.foreground,
          fontSize: 10,
          fontFamily: FONT,
          interval: 0,
          width: yLabelWidth,
          overflow: 'truncate',
        },
      },
      series: [
        {
          type: 'heatmap',
          data,
          itemStyle: { borderColor: surface, borderWidth: 2, borderRadius: 2 },
          label: { show: true, fontSize: 9, fontFamily: FONT },
          emphasis: { itemStyle: { borderColor: tokens.foreground, borderWidth: 1 } },
        },
      ],
    }
  }, [
    cells,
    colorFor,
    maxFor,
    tokens,
    tooltipFor,
    labelLayout,
    topMargin,
    xLabels,
    yLabelWidth,
    yLabels,
  ])

  return (
    <div ref={wrapperRef} className={cn('w-full', className)}>
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        notMerge
        lazyUpdate
        style={{ height, width: '100%' }}
        opts={{ renderer: 'canvas' }}
      />
    </div>
  )
}
