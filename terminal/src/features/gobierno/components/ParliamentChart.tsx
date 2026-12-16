import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { formatNumber } from '@/lib/format'
import type { BloqueCount } from '@/types/gobierno'
import { cn } from '@/lib/utils'

const PALETTE = [
  '#3b6ef5',
  '#e03131',
  '#2f9e44',
  '#e67700',
  '#9c36b5',
  '#0c8599',
  '#f59f00',
  '#5c7cfa',
  '#c2255c',
  '#862e9c',
  '#087f5b',
  '#7048e8',
  '#495057',
  '#d9480f',
]

interface ParliamentChartProps {
  bloques: BloqueCount[]
  className?: string
  /** Donut canvas height only (legend is HTML below). */
  height?: number
  mode?: 'donut' | 'bar'
}

export function ParliamentChart({
  bloques,
  className,
  height = 180,
  mode = 'donut',
}: ParliamentChartProps) {
  const tokens = useChartThemeTokens()

  const option = useMemo<EChartsOption>(() => {
    const data = bloques.map((b, i) => ({
      name: b.nombre,
      value: b.cantidad,
      itemStyle: { color: PALETTE[i % PALETTE.length] },
    }))

    if (mode === 'bar') {
      return {
        animation: false,
        grid: { left: 8, right: 28, top: 8, bottom: 8, containLabel: true },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          textStyle: { fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' },
          valueFormatter: (value) => {
            const n = typeof value === 'number' ? value : Number(value)
            return Number.isFinite(n) ? formatNumber(n, { maximumFractionDigits: 0 }) : '—'
          },
        },
        xAxis: {
          type: 'value',
          axisLabel: {
            color: tokens.muted,
            fontSize: 10,
            fontFamily: 'IBM Plex Mono, monospace',
            formatter: (value: number) =>
              formatNumber(value, { maximumFractionDigits: 0 }),
          },
          splitLine: { lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.5 } },
        },
        yAxis: {
          type: 'category',
          data: [...bloques].reverse().map((b) => b.nombre),
          axisLabel: {
            color: tokens.muted,
            fontSize: 9,
            fontFamily: 'IBM Plex Mono, monospace',
            width: 110,
            overflow: 'truncate',
          },
          axisTick: { show: false },
          axisLine: { show: false },
        },
        series: [
          {
            type: 'bar',
            data: [...bloques].reverse().map((b, i) => ({
              value: b.cantidad,
              itemStyle: { color: PALETTE[(bloques.length - 1 - i) % PALETTE.length] },
            })),
            barMaxWidth: 14,
            label: {
              show: true,
              position: 'right',
              color: tokens.muted,
              fontSize: 10,
              fontFamily: 'IBM Plex Mono, monospace',
            },
          },
        ],
      }
    }

    const total = bloques.reduce((s, b) => s + b.cantidad, 0)
    // Pixel radii (not %): ECharts % is vs the smaller side, so a wide
    // short canvas would keep the half-donut tiny. Anchor to height so the
    // arc fills the canvas with the flat edge on the bottom.
    const outerR = Math.round(height * 0.95)
    const innerR = Math.round(height * 0.55)

    return {
      animation: false,
      tooltip: {
        trigger: 'item',
        textStyle: { fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' },
        formatter: (params: unknown) => {
          const p = params as { name: string; value: number; percent: number }
          return `${p.name}<br/>${formatNumber(p.value, { maximumFractionDigits: 0 })} bancas (${formatNumber(p.percent)}%)`
        },
      },
      series: [
        {
          type: 'pie',
          radius: [innerR, outerR],
          center: ['50%', '100%'],
          startAngle: 180,
          endAngle: 360,
          data,
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: 11,
              fontFamily: 'IBM Plex Mono, monospace',
              color: tokens.foreground,
              formatter: '{b}\n{c}',
            },
          },
        },
        {
          type: 'pie',
          radius: [0, 0],
          center: ['50%', '100%'],
          silent: true,
          label: {
            show: true,
            position: 'center',
            // Sit the total label in the flat of the half-donut
            offset: [0, -Math.round(height * 0.28)],
            formatter: () => `{a|${total}}\n{b|bancas}`,
            rich: {
              a: {
                fontSize: 16,
                fontWeight: 600,
                fontFamily: 'IBM Plex Mono, monospace',
                color: tokens.foreground,
                lineHeight: 20,
              },
              b: {
                fontSize: 9,
                fontFamily: 'IBM Plex Mono, monospace',
                color: tokens.muted,
              },
            },
          },
          data: [{ value: 1, itemStyle: { color: 'transparent' } }],
        },
      ],
    }
  }, [bloques, height, mode, tokens])

  if (bloques.length === 0) return null

  if (mode === 'bar') {
    return (
      <div className={cn('w-full', className)} style={{ height }}>
        <ReactEChartsCore
          echarts={echarts}
          option={option}
          style={{ height: '100%', width: '100%' }}
          notMerge
          opts={{ renderer: 'canvas' }}
        />
      </div>
    )
  }

  return (
    <div className={cn('w-full space-y-2', className)}>
      <div style={{ height }}>
        <ReactEChartsCore
          echarts={echarts}
          option={option}
          style={{ height: '100%', width: '100%' }}
          notMerge
          opts={{ renderer: 'canvas' }}
        />
      </div>
      <ul className="grid max-h-[112px] grid-cols-2 gap-x-3 gap-y-1 overflow-y-auto pr-0.5">
        {bloques.map((b, i) => (
          <li
            key={b.nombre}
            className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px]"
            title={`${b.nombre} (${b.cantidad})`}
          >
            <span
              className="size-2 shrink-0 rounded-sm"
              style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
              aria-hidden
            />
            <span className="min-w-0 flex-1 truncate">{b.nombre}</span>
            <span className="text-foreground shrink-0 tabular-nums">{b.cantidad}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
