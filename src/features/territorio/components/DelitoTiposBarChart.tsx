import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { escapeHtml, formatNumber } from '@/lib/format'
import {
  truncateLabel,
  type DelitoTipoRankingRow,
} from '@/features/territorio/lib/delitos'

interface DelitoTiposBarChartProps {
  rows: DelitoTipoRankingRow[]
  valueLabel: string
  height?: number
}

export function DelitoTiposBarChart({
  rows,
  valueLabel,
  height = 280,
}: DelitoTiposBarChartProps) {
  const tokens = useChartThemeTokens()

  const option = useMemo<EChartsOption>(() => {
    const ordered = [...rows].reverse()
    return {
      animation: false,
      grid: { left: 4, right: 12, top: 8, bottom: 8, containLabel: true },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 11,
          fontFamily: 'IBM Plex Sans, sans-serif',
        },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [params]
          const first = items[0] as
            | { dataIndex?: number; value?: number }
            | undefined
          const row = first?.dataIndex != null ? ordered[first.dataIndex] : undefined
          if (!row) return ''
          return `<strong>${escapeHtml(row.nombre)}</strong><br/>${escapeHtml(valueLabel)}: ${escapeHtml(formatNumber(row.value, { maximumFractionDigits: 0 }))}`
        },
      },
      xAxis: {
        type: 'value',
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        splitLine: { lineStyle: { color: tokens.border } },
      },
      yAxis: {
        type: 'category',
        data: ordered.map((row) => truncateLabel(row.nombre)),
        axisLabel: {
          color: tokens.foreground,
          fontSize: 10,
          fontFamily: 'IBM Plex Sans, sans-serif',
          width: 120,
          overflow: 'truncate',
        },
        axisTick: { show: false },
        axisLine: { show: false },
      },
      series: [
        {
          type: 'bar',
          data: ordered.map((row) => row.value),
          barMaxWidth: 14,
          itemStyle: { color: tokens.chart1, borderRadius: [0, 2, 2, 0] },
        },
      ],
    }
  }, [rows, tokens, valueLabel])

  return (
    <ReactEChartsCore
      echarts={echarts}
      option={option}
      style={{ height, width: '100%' }}
      notMerge
      opts={{ renderer: 'canvas' }}
    />
  )
}
