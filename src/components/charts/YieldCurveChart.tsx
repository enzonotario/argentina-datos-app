import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, resolveCssColor } from '@/lib/chart-theme'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { LetraRow, LetraTipo } from '@/types/economia'

export type YieldMetric = 'tem' | 'tna'

interface YieldCurveChartProps {
  letras: LetraRow[]
  metric: YieldMetric
  className?: string
  height?: number
}

type ScatterDatum = [number, number, string, LetraTipo]

function yieldOf(row: LetraRow, metric: YieldMetric): number {
  return metric === 'tem' ? row.temPorcentaje : row.tnaPorcentaje
}

/**
 * Least-squares fit y = a + b·ln(x). Standard way to draw a fixed-rate
 * yield curve from a handful of bills: smooth, concave, robust to gaps.
 * Returns null when there are not enough points to fit.
 */
function fitLogCurve(points: Array<[number, number]>): ((x: number) => number) | null {
  const valid = points.filter(([x, y]) => x > 0 && Number.isFinite(y))
  if (valid.length < 3) return null
  const n = valid.length
  let sx = 0
  let sy = 0
  let sxx = 0
  let sxy = 0
  for (const [x, y] of valid) {
    const lx = Math.log(x)
    sx += lx
    sy += y
    sxx += lx * lx
    sxy += lx * y
  }
  const denom = n * sxx - sx * sx
  if (Math.abs(denom) < 1e-9) return null
  const b = (n * sxy - sx * sy) / denom
  const a = (sy - b * sx) / n
  return (x: number) => a + b * Math.log(x)
}

export function YieldCurveChart({
  letras,
  metric,
  className,
  height = 280,
}: YieldCurveChartProps) {
  const tokens = useChartThemeTokens()

  const option = useMemo<EChartsOption>(() => {
    const lecapColor = resolveCssColor(tokens.chart1, '#3b82f6')
    const boncapColor = resolveCssColor(tokens.chart3, '#f59e0b')
    const lineColor = resolveCssColor(tokens.muted, '#888888')

    const byTipo: Record<LetraTipo, ScatterDatum[]> = {
      LECAP: [],
      BONCAP: [],
    }
    for (const row of letras) {
      const y = yieldOf(row, metric)
      if (!Number.isFinite(row.diasAlVencimiento) || !Number.isFinite(y)) continue
      byTipo[row.tipo].push([row.diasAlVencimiento, y, row.ticker, row.tipo])
    }

    const allSorted = [...byTipo.LECAP, ...byTipo.BONCAP].sort(
      (a, b) => a[0] - b[0],
    )
    const unit = metric === 'tem' ? 'TEM %' : 'TNA %'
    const durationByTicker = new Map(
      letras.map((row) => [row.ticker, row.duracionAnios ?? null]),
    )

    const fit = fitLogCurve(allSorted.map(([x, y]) => [x, y]))
    const fitted: Array<[number, number]> = []
    if (fit && allSorted.length > 0) {
      const minX = Math.max(1, allSorted[0]![0])
      const maxX = allSorted[allSorted.length - 1]![0]
      const steps = 80
      for (let i = 0; i <= steps; i++) {
        const x = minX + ((maxX - minX) * i) / steps
        fitted.push([x, fit(x)])
      }
    }

    return {
      animation: false,
      grid: { left: 48, right: 16, top: 40, bottom: 36 },
      legend: {
        data: ['LECAP', 'BONCAP'],
        top: 0,
        right: 0,
        itemWidth: 10,
        itemHeight: 6,
        textStyle: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
        },
      },
      tooltip: {
        trigger: 'item',
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 11,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        formatter: (params) => {
          const p = Array.isArray(params) ? params[0] : params
          const raw = (p as { data?: ScatterDatum }).data
          if (!raw || !Array.isArray(raw)) return '—'
          const [dias, y, ticker, tipo] = raw
          const duration = durationByTicker.get(ticker)
          const durationLine =
            duration == null
              ? ''
              : `<br/>Duración ${formatNumber(duration, { maximumFractionDigits: 2 })} años`
          return `${ticker} · ${tipo}<br/>${dias} d · ${unit} ${formatNumber(y)}${durationLine}`
        },
      },
      xAxis: {
        type: 'value',
        name: 'Días al vencimiento',
        nameLocation: 'middle',
        nameGap: 22,
        nameTextStyle: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        splitLine: {
          lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 },
        },
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        axisLine: { lineStyle: { color: tokens.border } },
      },
      yAxis: {
        type: 'value',
        scale: true,
        name: unit,
        nameTextStyle: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        splitLine: {
          lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 },
        },
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          formatter: (v: number) => formatNumber(v),
        },
      },
      series: [
        {
          name: 'Curva',
          type: 'line',
          data: fitted,
          showSymbol: false,
          smooth: true,
          lineStyle: { width: 1.5, color: lineColor, opacity: 0.7, type: 'dashed' },
          z: 1,
          tooltip: { show: false },
        },
        {
          name: 'LECAP',
          type: 'scatter',
          data: byTipo.LECAP,
          symbolSize: 9,
          itemStyle: { color: lecapColor },
          label: {
            show: true,
            formatter: (p) => {
              const d = (p as { data?: ScatterDatum }).data
              return d?.[2] ?? ''
            },
            position: 'top',
            fontSize: 9,
            fontFamily: 'IBM Plex Mono, monospace',
            color: tokens.muted,
          },
          z: 2,
        },
        {
          name: 'BONCAP',
          type: 'scatter',
          data: byTipo.BONCAP,
          symbolSize: 9,
          itemStyle: { color: boncapColor },
          label: {
            show: true,
            formatter: (p) => {
              const d = (p as { data?: ScatterDatum }).data
              return d?.[2] ?? ''
            },
            position: 'top',
            fontSize: 9,
            fontFamily: 'IBM Plex Mono, monospace',
            color: tokens.muted,
          },
          z: 2,
        },
      ],
    }
  }, [letras, metric, tokens])

  return (
    <ReactEChartsCore
      echarts={echarts}
      option={option}
      notMerge
      lazyUpdate
      className={cn('w-full', className)}
      style={{ height }}
    />
  )
}
