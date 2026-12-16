import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import type { CustomSeriesOption } from 'echarts/charts'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

const MONO = 'IBM Plex Mono, ui-monospace, monospace'

export type GapBarTone =
  'positive' | 'negative' | 'benchmark' | 'neutral' | 'series-1' | 'series-2' | 'series-3'

export interface GapBarItem {
  label: string
  value: number
  /** Preformatted note drawn in the right column, e.g. "+1,2 pp". */
  note?: string | null
  noteTone?: 'positive' | 'negative' | 'muted'
  barTone?: GapBarTone
  /** Extra tooltip lines under the label. */
  detail?: string
}

export interface GapBarReference {
  value: number
  label: string
}

interface GapBarChartProps {
  items: GapBarItem[]
  reference?: GapBarReference | null
  className?: string
  height?: number
  unit?: string
  ariaLabel?: string
}

interface GridRect {
  x: number
  y: number
  width: number
  height: number
}

function withAlpha(color: string, alpha: number): string {
  const match = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/)
  if (!match) return color
  return `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${alpha})`
}

function textWidth(text: string, size = 10): number {
  return text.length * size * 0.62
}

export function GapBarChart({
  items,
  reference = null,
  className,
  height,
  unit = '%',
  ariaLabel,
}: GapBarChartProps) {
  const tokens = useChartThemeTokens()
  const resolvedHeight = height ?? Math.max(168, items.length * 34 + 36)

  const option = useMemo<EChartsOption>(() => {
    if (items.length === 0) return {}

    const fmt = (n: number) =>
      formatNumber(n, { maximumFractionDigits: 1, minimumFractionDigits: 1 })
    const positive = tokens.positive
    const negative = tokens.negative
    const muted = tokens.muted
    const foreground = tokens.foreground
    const benchmark = tokens.chart3
    const seriesColors = [tokens.chart1, tokens.chart3, tokens.chart5]

    const toneColor = (tone: GapBarTone | undefined): string => {
      if (tone === 'positive') return positive
      if (tone === 'negative') return negative
      if (tone === 'benchmark') return benchmark
      if (tone === 'series-2') return seriesColors[1]!
      if (tone === 'series-3') return seriesColors[2]!
      if (tone === 'series-1') return seriesColors[0]!
      return seriesColors[0]!
    }

    const noteColor = (tone: GapBarItem['noteTone']): string => {
      if (tone === 'positive') return positive
      if (tone === 'negative') return negative
      return muted
    }

    const domain = items.map((item) => item.value)
    if (reference && Number.isFinite(reference.value)) domain.push(reference.value)
    const rawMin = Math.min(0, ...domain)
    const rawMax = Math.max(...domain)
    const span = Math.max(rawMax - rawMin, 1)
    const xMin = rawMin < 0 ? rawMin - span * 0.04 : 0
    const xMax = rawMax + span * 0.06

    const longestLabel = items.reduce((max, item) => Math.max(max, item.label.length), 0)
    const gridLeft = Math.min(148, Math.max(84, Math.ceil(longestLabel * 6.3 + 16)))
    let gridRight = 72
    for (const item of items) {
      const valueText = `${fmt(item.value)}${unit}`
      const note = item.note ?? ''
      const width = textWidth(valueText) + (note ? textWidth(note) + 8 : 0) + 16
      if (width > gridRight) gridRight = width
    }
    gridRight = Math.min(168, Math.ceil(gridRight))

    const renderItem: NonNullable<CustomSeriesOption['renderItem']> = (params, api) => {
      const item = items[params.dataIndex]
      if (!item) return null
      const start = api.coord([xMin < 0 ? 0 : xMin, params.dataIndex])
      const end = api.coord([item.value, params.dataIndex])
      if (start.length < 2 || end.length < 2) return null

      const grid = params.coordSys as unknown as GridRect
      const size = api.size?.([0, 1])
      const band = Array.isArray(size) ? Number(size[1]) : 28
      const y = start[1] ?? 0
      const trackH = Math.min(16, Math.max(8, band * 0.5))
      const barH = Math.min(10, trackH * 0.7)
      const x0 = start[0] ?? 0
      const x1 = end[0] ?? 0
      const barX = Math.min(x0, x1)
      const barW = Math.max(Math.abs(x1 - x0), item.value === 0 ? 0 : 1.5)
      const children: object[] = []

      if (Number.isFinite(grid.x) && Number.isFinite(grid.width)) {
        children.push({
          type: 'rect',
          silent: true,
          shape: {
            x: grid.x,
            y: y - trackH / 2,
            width: grid.width,
            height: trackH,
            r: 2,
          },
          style: { fill: withAlpha(muted, 0.14) },
        })
      }

      if (barW > 0) {
        children.push({
          type: 'rect',
          silent: true,
          shape: { x: barX, y: y - barH / 2, width: barW, height: barH, r: 2 },
          style: { fill: toneColor(item.barTone) },
        })
      }

      const valueText = `${fmt(item.value)}${unit}`
      const labelX = grid.x + grid.width + 8
      children.push({
        type: 'text',
        silent: true,
        style: {
          text: valueText,
          x: labelX,
          y,
          fill: foreground,
          align: 'left',
          verticalAlign: 'middle',
          font: api.font({ fontSize: 10, fontFamily: MONO }),
        },
      })

      if (item.note) {
        children.push({
          type: 'text',
          silent: true,
          style: {
            text: item.note,
            x: labelX + textWidth(valueText) + 6,
            y,
            fill: noteColor(item.noteTone),
            align: 'left',
            verticalAlign: 'middle',
            font: api.font({ fontSize: 10, fontWeight: 600, fontFamily: MONO }),
          },
        })
      }

      return {
        type: 'group',
        children,
      } as ReturnType<NonNullable<CustomSeriesOption['renderItem']>>
    }

    const renderReference: NonNullable<CustomSeriesOption['renderItem']> = (
      params,
      api,
    ) => {
      if (!reference || !Number.isFinite(reference.value)) return null
      const point = api.coord([reference.value, 0])
      if (point.length < 2) return null
      const grid = params.coordSys as unknown as GridRect
      const x = point[0] ?? 0
      if (
        !Number.isFinite(x) ||
        !Number.isFinite(grid.y) ||
        !Number.isFinite(grid.height)
      ) {
        return null
      }

      const label = reference.label
      const labelW = textWidth(label, 10)
      const canvasW = api.getWidth()
      let textX = x - labelW / 2
      textX = Math.max(4, Math.min(textX, canvasW - labelW - 4))

      return {
        type: 'group',
        children: [
          {
            type: 'line',
            silent: true,
            shape: { x1: x, y1: grid.y, x2: x, y2: grid.y + grid.height },
            style: { stroke: foreground, lineWidth: 1, lineDash: [3, 3] },
          },
          {
            type: 'text',
            silent: true,
            style: {
              text: label,
              x: textX,
              y: 2,
              fill: muted,
              align: 'left',
              verticalAlign: 'top',
              font: api.font({ fontSize: 10, fontFamily: MONO }),
            },
          },
        ],
      } as ReturnType<NonNullable<CustomSeriesOption['renderItem']>>
    }

    return {
      animation: false,
      grid: { left: gridLeft, right: gridRight, top: 18, bottom: 22 },
      tooltip: {
        trigger: 'item',
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 11,
          fontFamily: MONO,
        },
        formatter: (raw) => {
          const param = Array.isArray(raw) ? raw[0] : raw
          const index =
            param && typeof param === 'object' && 'dataIndex' in param
              ? Number(param.dataIndex)
              : NaN
          const item = items[index]
          if (!item) return ''
          const lines = [item.label]
          if (item.detail) lines.push(item.detail)
          lines.push(`${fmt(item.value)}${unit}`)
          if (item.note) lines.push(item.note)
          return lines.join('<br/>')
        },
      },
      xAxis: {
        type: 'value',
        min: xMin,
        max: xMax,
        axisLabel: {
          color: muted,
          fontSize: 10,
          fontFamily: MONO,
          hideOverlap: true,
          showMaxLabel: false,
          formatter: (value: number) => fmt(value),
        },
        splitNumber: 4,
        axisLine: { lineStyle: { color: tokens.border } },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.55 } },
      },
      yAxis: {
        type: 'category',
        data: items.map((item) => item.label),
        inverse: true,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: foreground,
          fontSize: 10,
          fontFamily: MONO,
          fontWeight: 500,
          width: gridLeft - 12,
          overflow: 'truncate',
        },
      },
      series: [
        {
          type: 'custom',
          coordinateSystem: 'cartesian2d',
          clip: false,
          renderItem,
          data: items.map((item, index) => [index, item.value]),
          encode: { x: 1, y: 0 },
          tooltip: { show: true },
        },
        {
          type: 'custom',
          coordinateSystem: 'cartesian2d',
          clip: false,
          silent: true,
          renderItem: renderReference,
          data: reference ? [[reference.value, 0]] : [],
          encode: { x: 0, y: 1 },
          tooltip: { show: false },
        },
      ],
    }
  }, [items, reference, tokens, unit])

  const summary =
    ariaLabel ??
    items
      .map((item) =>
        `${item.label} ${formatNumber(item.value)}${unit} ${item.note ?? ''}`.trim(),
      )
      .join('; ')

  return (
    <div role="img" aria-label={summary || undefined}>
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        notMerge
        lazyUpdate
        className={cn('w-full', className)}
        style={{ height: resolvedHeight }}
      />
    </div>
  )
}
