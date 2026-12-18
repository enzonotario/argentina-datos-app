import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens, resolveCssColor } from '@/lib/chart-theme'
import { formatAxisCompact, formatNumber } from '@/lib/format'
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
}

export function TimeSeriesChart({
  series,
  className,
  height = 220,
  showLegend = true,
  formatValue,
  unionDates = false,
  yMin,
}: TimeSeriesChartProps) {
  const tokens = useChartThemeTokens()

  const option = useMemo<EChartsOption>(() => {
    const fmt = formatValue ?? ((n: number) =>
      Math.abs(n) >= 1000 ? formatAxisCompact(n) : formatNumber(n))
    const axisFmt = formatValue ?? formatAxisCompact
    const palette = [
      tokens.chart1,
      tokens.chart2,
      tokens.chart3,
      tokens.chart4,
      tokens.chart5,
    ]
    const allDates = () =>
      Array.from(new Set(series.flatMap((s) => s.data.map((p) => p.date)))).sort()
    const categories = unionDates
      ? allDates()
      : (series[0]?.data.map((p) => p.date) ?? allDates())

    return {
      animation: false,
      color: palette,
      grid: {
        left: 52,
        right: 12,
        top: showLegend ? 28 : 12,
        bottom: 28,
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
        const color = resolveCssColor(s.color ?? palette[index % palette.length]!, palette[0]!)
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

        return {
          id: s.id,
          name: s.name,
          type: 'line' as const,
          data: values,
          showSymbol: false,
          lineStyle: { width: 1.5, color },
          itemStyle: { color },
          areaStyle:
            type === 'area'
              ? {
                  color,
                  opacity: 0.12,
                }
              : undefined,
        }
      }),
    }
  }, [series, showLegend, tokens, formatValue, unionDates, yMin])

  return (
    <div className={cn('w-full', className)} style={{ height }}>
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
