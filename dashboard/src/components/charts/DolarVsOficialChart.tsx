import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import type { CustomSeriesOption } from 'echarts/charts'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { resolveCssColor, useChartThemeTokens } from '@/lib/chart-theme'
import {
  formatSpreadLabel,
  type DolarSpreadRow,
} from '@/features/economia/lib/dolar-spread'
import { formatDate, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

interface DolarVsOficialChartProps {
  rows: DolarSpreadRow[]
  className?: string
  height?: number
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

function arrowHead(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  size: number,
): number[][] {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy)
  if (len < 1) return []
  const ux = dx / len
  const uy = dy / len
  const px = -uy
  const py = ux
  return [
    [x2, y2],
    [x2 - ux * size + px * size * 0.42, y2 - uy * size + py * size * 0.42],
    [x2 - ux * size - px * size * 0.42, y2 - uy * size - py * size * 0.42],
  ]
}

export function DolarVsOficialChart({
  rows,
  className,
  height,
}: DolarVsOficialChartProps) {
  const tokens = useChartThemeTokens()
  const resolvedHeight = height ?? Math.max(220, rows.length * 32 + 48)

  const option = useMemo<EChartsOption>(() => {
    const oficial = rows.find((row) => row.isOficial)?.venta
    if (oficial == null || rows.length === 0) return {}

    const prices = rows.map((row) => row.venta)
    const min = Math.min(...prices, oficial)
    const max = Math.max(...prices, oficial)
    const span = Math.max(max - min, 1)
    const anchor = resolveCssColor(tokens.chart1, '#3b6ef5')
    const premium = resolveCssColor(tokens.chart4, '#e03131')
    const discount = resolveCssColor(tokens.chart2, '#2f9e44')
    const muted = resolveCssColor(tokens.muted, '#888888')
    const foreground = resolveCssColor(tokens.foreground, '#222222')
    const band = withAlpha(anchor, 0.1)

    const renderItem: NonNullable<CustomSeriesOption['renderItem']> = (params, api) => {
      const row = rows[params.dataIndex]
      if (!row) return null
      const start = api.coord([oficial, params.dataIndex])
      const end = api.coord([row.venta, params.dataIndex])
      if (start.length < 2 || end.length < 2) return null

      const grid = params.coordSys as unknown as GridRect
      const size = api.size?.([0, 1])
      const bandH = Array.isArray(size) ? Number(size[1]) : 24
      const y = start[1] ?? 0
      const x0 = start[0] ?? 0
      const x1 = end[0] ?? 0
      const arrowColor = row.isOficial ? anchor : row.brecha >= 0 ? premium : discount
      const label = formatSpreadLabel(row.brecha, row.venta)
      const children: object[] = []

      if (Number.isFinite(grid.x) && Number.isFinite(grid.width)) {
        children.push({
          type: 'rect',
          shape: {
            x: grid.x,
            y: y - bandH / 2,
            width: grid.width,
            height: bandH,
          },
          style: { fill: row.isOficial ? band : 'rgba(0,0,0,0.001)' },
        })
      }

      if (params.dataIndex === 0 && rows.length > 1) {
        const top = api.coord([oficial, 0])
        const bottom = api.coord([oficial, rows.length - 1])
        if (top.length >= 2 && bottom.length >= 2) {
          children.push({
            type: 'line',
            silent: true,
            shape: { x1: top[0], y1: top[1], x2: bottom[0], y2: bottom[1] },
            style: { stroke: muted, lineWidth: 1, lineDash: [2, 3] },
          })
        }
      }

      const dx = x1 - x0
      const dy = (end[1] ?? y) - y
      const len = Math.hypot(dx, dy)
      if (!row.isOficial && len >= 2) {
        const ux = dx / len
        const uy = dy / len
        children.push({
          type: 'line',
          silent: true,
          shape: {
            x1: x0,
            y1: y,
            x2: x1 - ux * 2,
            y2: y - uy * 2,
          },
          style: { stroke: arrowColor, lineWidth: 1.5 },
        })
        const head = arrowHead(x0, y, x1, y, 7)
        if (head.length === 3) {
          children.push({
            type: 'polygon',
            silent: true,
            shape: { points: head },
            style: { fill: arrowColor },
          })
        }
      }

      children.push({
        type: 'circle',
        silent: true,
        shape: { cx: x0, cy: y, r: row.isOficial ? 5 : 3.5 },
        style: {
          fill: row.isOficial ? anchor : muted,
          stroke: tokens.popover,
          lineWidth: row.isOficial ? 1.5 : 0,
        },
      })

      const labelW = label.length * 6.2
      const canvasRight = api.getWidth() - 6
      let textX = Math.max(x0, x1) + 8
      if (textX + labelW > canvasRight) textX = Math.max(x0 + 8, canvasRight - labelW)

      children.push({
        type: 'text',
        silent: true,
        style: {
          text: label,
          x: textX,
          y,
          fill: foreground,
          align: 'left',
          verticalAlign: 'middle',
          font: api.font({
            fontSize: 10,
            fontWeight: row.isOficial ? 600 : 400,
            fontFamily: 'IBM Plex Mono, ui-monospace, monospace',
          }),
        },
      })

      return {
        type: 'group',
        children,
      } as ReturnType<NonNullable<CustomSeriesOption['renderItem']>>
    }

    return {
      animation: false,
      grid: { left: 84, right: 128, top: 8, bottom: 28 },
      tooltip: {
        trigger: 'item',
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 11,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        formatter: (raw) => {
          const param = Array.isArray(raw) ? raw[0] : raw
          const index =
            param && typeof param === 'object' && 'dataIndex' in param
              ? Number(param.dataIndex)
              : NaN
          const row = rows[index]
          if (!row) return ''
          const when = formatDate(row.fechaActualizacion, 'dd/MM HH:mm')
          return [
            row.label,
            `Compra ${formatNumber(row.compra)}`,
            `Venta ${formatNumber(row.venta)}`,
            when,
          ].join('<br/>')
        },
      },
      xAxis: {
        type: 'value',
        min: min - span * 0.04,
        max: max + span * 0.02,
        axisLabel: {
          color: muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          hideOverlap: true,
          showMaxLabel: false,
          showMinLabel: false,
          formatter: (value: number) => formatNumber(value, { maximumFractionDigits: 0 }),
        },
        splitNumber: 4,
        axisLine: { lineStyle: { color: tokens.border } },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 } },
      },
      yAxis: {
        type: 'category',
        data: rows.map((row) => row.label),
        inverse: true,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: foreground,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          fontWeight: 500,
        },
      },
      series: [
        {
          type: 'custom',
          coordinateSystem: 'cartesian2d',
          clip: false,
          renderItem,
          data: rows.map((row, index) => [index, row.venta]),
          encode: { x: 1, y: 0 },
        },
      ],
    }
  }, [rows, tokens])

  const summary = rows
    .map((row) => `${row.label} ${formatSpreadLabel(row.brecha, row.venta)}`)
    .join('; ')

  return (
    <div
      role="img"
      aria-label={summary ? `Cotizaciones contra el oficial. ${summary}` : undefined}
    >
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
