import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { formatDate, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Dated sparkline point — `date` is ISO date or datetime from the source series. */
export type SparkPoint = { date: string; value: number }

interface MetricSparklineProps {
  data: SparkPoint[]
  className?: string
  height?: number
  positive?: boolean
  /** Formats the hovered value like the card headline (unit included). */
  formatValue?: (value: number) => string
}

/** True when the ISO string carries a meaningful clock time (intraday). */
function hasIntradayTime(date: string): boolean {
  const t = date.match(/T(\d{2}):(\d{2})(?::(\d{2}))?/)
  if (!t) return false
  const h = Number(t[1])
  const m = Number(t[2])
  const s = Number(t[3] ?? '0')
  return h !== 0 || m !== 0 || s !== 0
}

type SparkGranularity = 'intraday' | 'daily' | 'monthly' | 'yearly'

const DAY_MS = 86_400_000

/**
 * Infer the series frequency from the median gap between points so the
 * tooltip shows only meaningful date parts (e.g. MM/yyyy for monthly data).
 */
function inferGranularity(points: SparkPoint[]): SparkGranularity {
  if (points.some((p) => p.date && hasIntradayTime(p.date))) return 'intraday'
  const times = points
    .map((p) => Date.parse(p.date))
    .filter((t) => Number.isFinite(t))
    .sort((a, b) => a - b)
  if (times.length < 2) return 'daily'
  const gaps = times.slice(1).map((t, i) => (t - times[i]!) / DAY_MS)
  gaps.sort((a, b) => a - b)
  const median = gaps[Math.floor(gaps.length / 2)]!
  if (median >= 300) return 'yearly'
  if (median >= 25) return 'monthly'
  return 'daily'
}

function formatSparkDate(date: string, granularity: SparkGranularity): string {
  if (!date) return ''
  switch (granularity) {
    case 'intraday':
      return hasIntradayTime(date)
        ? formatDate(date, 'dd/MM HH:mm')
        : formatDate(date, 'dd/MM/yyyy')
    case 'monthly':
      return formatDate(date, 'MM/yyyy')
    case 'yearly':
      return formatDate(date, 'yyyy')
    default:
      return formatDate(date, 'dd/MM/yyyy')
  }
}

export function MetricSparkline({
  data,
  className,
  height = 32,
  positive,
  formatValue,
}: MetricSparklineProps) {
  const tokens = useChartThemeTokens()
  const values = useMemo(() => data.map((p) => p.value), [data])
  const trendPositive =
    positive ??
    (values.length >= 2 ? values[values.length - 1]! >= values[0]! : true)

  const option = useMemo<EChartsOption>(() => {
    const color = trendPositive ? tokens.positive : tokens.negative
    const fmt = formatValue ?? ((n: number) => formatNumber(n))
    const categories = data.map((p, i) => p.date || String(i))
    const granularity = inferGranularity(data)

    return {
      animation: false,
      grid: { left: 0, right: 0, top: 2, bottom: 2 },
      tooltip: {
        trigger: 'axis',
        confine: true,
        appendTo: 'body',
        borderWidth: 1,
        padding: [4, 6],
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        axisPointer: {
          type: 'line',
          snap: true,
          lineStyle: {
            color: tokens.muted,
            width: 1,
            type: 'solid',
            opacity: 0.55,
          },
          label: { show: false },
        },
        formatter: (params) => {
          const item = Array.isArray(params) ? params[0] : params
          if (!item || typeof item !== 'object') return ''
          const idx =
            'dataIndex' in item && typeof item.dataIndex === 'number'
              ? item.dataIndex
              : -1
          const point = idx >= 0 ? data[idx] : undefined
          if (!point || !Number.isFinite(point.value)) return ''
          const valueText = fmt(point.value)
          const dateText = point.date ? formatSparkDate(point.date, granularity) : ''
          return dateText ? `${dateText} · ${valueText}` : valueText
        },
      },
      xAxis: {
        type: 'category',
        show: false,
        data: categories,
        boundaryGap: false,
      },
      yAxis: { type: 'value', show: false, scale: true },
      series: [
        {
          type: 'line',
          data: values,
          showSymbol: false,
          symbol: 'circle',
          symbolSize: 5,
          triggerLineEvent: true,
          lineStyle: { width: 1.25, color },
          itemStyle: { color },
          emphasis: {
            scale: false,
            itemStyle: {
              color,
              borderColor: tokens.popover,
              borderWidth: 1.5,
            },
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color },
                { offset: 1, color: 'transparent' },
              ],
            },
            opacity: 0.2,
          },
        },
      ],
    }
  }, [data, values, tokens, trendPositive, formatValue])

  if (data.length < 2) {
    return <div className={cn('bg-muted/40 h-8 w-full rounded', className)} />
  }

  return (
    <div className={cn('w-full', className)} style={{ height }}>
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        style={{ height: '100%', width: '100%' }}
        opts={{ renderer: 'canvas' }}
        onChartReady={(chart) => {
          chart.getZr().off('contextmenu')
        }}
      />
    </div>
  )
}
