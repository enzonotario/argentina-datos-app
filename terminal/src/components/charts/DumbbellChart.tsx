import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import type { CustomSeriesOption } from 'echarts/charts'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

const MONO = 'IBM Plex Mono, ui-monospace, monospace'

export interface DumbbellItem {
  label: string
  left: number | null
  right: number | null
  /** Preformatted annotation in the right column. */
  note?: string | null
  detail?: string
}

interface DumbbellChartProps {
  items: DumbbellItem[]
  leftName: string
  rightName: string
  className?: string
  height?: number
  ariaLabel?: string
}

interface GridRect {
  x: number
  y: number
  width: number
  height: number
}

function textWidth(text: string, size = 10): number {
  return text.length * size * 0.62
}

export function DumbbellChart({
  items,
  leftName,
  rightName,
  className,
  height,
  ariaLabel,
}: DumbbellChartProps) {
  const tokens = useChartThemeTokens()
  const resolvedHeight = height ?? Math.max(180, items.length * 32 + 28)

  const option = useMemo<EChartsOption>(() => {
    if (items.length === 0) return {}

    const fmt = (n: number) => formatNumber(n, { maximumFractionDigits: 2 })
    const axisFmt = (n: number) => formatNumber(n, { maximumFractionDigits: 0 })
    const leftColor = tokens.chart1
    const rightColor = tokens.chart5
    const muted = tokens.muted
    const foreground = tokens.foreground

    const values = items.flatMap((item) =>
      [item.left, item.right].filter(
        (value): value is number => value != null && Number.isFinite(value),
      ),
    )
    if (values.length === 0) return {}
    const rawMin = Math.min(...values)
    const rawMax = Math.max(...values)
    const span = Math.max(rawMax - rawMin, 1)
    const xMin = rawMin - span * 0.08
    const xMax = rawMax + span * 0.08

    const longestLabel = items.reduce((max, item) => Math.max(max, item.label.length), 0)
    const gridLeft = Math.min(120, Math.max(44, Math.ceil(longestLabel * 6.4 + 14)))
    let gridRight = 56
    for (const item of items) {
      if (!item.note) continue
      gridRight = Math.max(gridRight, textWidth(item.note) + 16)
    }
    gridRight = Math.min(120, Math.ceil(gridRight))

    const renderItem: NonNullable<CustomSeriesOption['renderItem']> = (params, api) => {
      const item = items[params.dataIndex]
      if (!item) return null
      const anchor = item.left ?? item.right
      if (anchor == null) return null
      const yPoint = api.coord([anchor, params.dataIndex])
      if (yPoint.length < 2) return null
      const y = yPoint[1] ?? 0
      const grid = params.coordSys as unknown as GridRect
      const children: object[] = []

      const xOf = (value: number | null): number | null => {
        if (value == null || !Number.isFinite(value)) return null
        const point = api.coord([value, params.dataIndex])
        const x = point[0]
        return x != null && Number.isFinite(x) ? x : null
      }

      const xLeft = xOf(item.left)
      const xRight = xOf(item.right)

      if (xLeft != null && xRight != null && Math.abs(xRight - xLeft) >= 1) {
        children.push({
          type: 'line',
          silent: true,
          shape: { x1: xLeft, y1: y, x2: xRight, y2: y },
          style: { stroke: muted, lineWidth: 1.5 },
        })
      }

      const dot = (x: number, fill: string) => ({
        type: 'circle',
        silent: true,
        shape: { cx: x, cy: y, r: 5 },
        style: { fill, stroke: tokens.popover, lineWidth: 1.5 },
      })
      if (xLeft != null) children.push(dot(xLeft, leftColor))
      if (xRight != null) children.push(dot(xRight, rightColor))

      if (item.note && Number.isFinite(grid.x) && Number.isFinite(grid.width)) {
        children.push({
          type: 'text',
          silent: true,
          style: {
            text: item.note,
            x: grid.x + grid.width + 8,
            y,
            fill: foreground,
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

    return {
      animation: false,
      grid: { left: gridLeft, right: gridRight, top: 8, bottom: 24 },
      tooltip: {
        trigger: 'item',
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: { color: tokens.foreground, fontSize: 11, fontFamily: MONO },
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
          lines.push(`${leftName}: ${item.left == null ? '—' : fmt(item.left)}`)
          lines.push(`${rightName}: ${item.right == null ? '—' : fmt(item.right)}`)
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
          showMinLabel: false,
          formatter: (value: number) => axisFmt(value),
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
        },
      },
      series: [
        {
          type: 'custom',
          coordinateSystem: 'cartesian2d',
          clip: false,
          renderItem,
          data: items.map((item, index) => [index, item.left ?? item.right ?? 0]),
          encode: { x: 1, y: 0 },
        },
      ],
    }
  }, [items, leftName, rightName, tokens])

  const summary =
    ariaLabel ?? items.map((item) => `${item.label} ${item.note ?? ''}`.trim()).join('; ')

  return (
    <div role="img" aria-label={summary || undefined}>
      <div className="text-muted-foreground mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px]">
        <span className="inline-flex items-center gap-1">
          <span className="bg-chart-1 size-1.5 rounded-full" />
          {leftName}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="bg-chart-5 size-1.5 rounded-full" />
          {rightName}
        </span>
      </div>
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
