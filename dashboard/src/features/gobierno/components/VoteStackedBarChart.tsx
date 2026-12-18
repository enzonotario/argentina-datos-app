import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { readThemeColor, useChartThemeTokens } from '@/lib/chart-theme'
import { escapeHtml, formatNumber } from '@/lib/format'
import {
  isDarkTheme,
  VOTE_LABELS,
  voteColor,
  type VoteGroupRow,
  type VoteKey,
} from '@/features/gobierno/lib/votes'
import { cn } from '@/lib/utils'

interface VoteStackedBarChartProps {
  rows: VoteGroupRow[]
  voteKeys: VoteKey[]
  /** `count`: stacked members; `percent`: 100% stacked share per row. */
  mode?: 'count' | 'percent'
  labelWidth?: number
  rowHeight?: number
  className?: string
}

const FONT = 'IBM Plex Mono, monospace'

/** Horizontal stacked bars of votes by type, one bar per group (provincia / bloque). */
export function VoteStackedBarChart({
  rows,
  voteKeys,
  mode = 'count',
  labelWidth = 112,
  rowHeight = 18,
  className,
}: VoteStackedBarChartProps) {
  const tokens = useChartThemeTokens()
  const height = rows.length * rowHeight + 36

  const option = useMemo<EChartsOption>(() => {
    void tokens.tick
    const dark = isDarkTheme()
    const surface = readThemeColor('--panel', '#ffffff')
    const percent = mode === 'percent'
    const value = (row: VoteGroupRow, key: VoteKey) =>
      percent ? (row.total ? (row.counts[key] / row.total) * 100 : 0) : row.counts[key]
    const fmtValue = (n: number) =>
      percent
        ? `${formatNumber(n, { maximumFractionDigits: 0 })}%`
        : formatNumber(n, { maximumFractionDigits: 0 })

    return {
      animation: false,
      grid: { left: labelWidth + 8, right: 12, top: 4, bottom: 24 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: { color: tokens.foreground, fontSize: 11, fontFamily: FONT },
        formatter: (params: unknown) => {
          const list = params as Array<{ dataIndex: number }>
          const row = rows[list[0]?.dataIndex ?? -1]
          if (!row) return ''
          const lines = voteKeys
            .filter((k) => row.counts[k] > 0)
            .map((k) => {
              const share = row.total ? (row.counts[k] / row.total) * 100 : 0
              return `<span style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:6px;background:${voteColor(k, dark)}"></span>${VOTE_LABELS[k]}: ${row.counts[k]} (${formatNumber(share, { maximumFractionDigits: 0 })}%)`
            })
          return [`<b>${escapeHtml(row.label)}</b> · ${row.total}`, ...lines].join('<br/>')
        },
      },
      xAxis: {
        type: 'value',
        max: percent ? 100 : undefined,
        minInterval: 1,
        splitLine: { lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 } },
        axisLabel: {
          color: tokens.muted,
          fontSize: 9,
          fontFamily: FONT,
          formatter: (v: number) => fmtValue(v),
        },
      },
      yAxis: {
        type: 'category',
        data: rows.map((r) => r.label),
        inverse: true,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: tokens.foreground,
          fontSize: 9,
          fontFamily: FONT,
          interval: 0,
          width: labelWidth,
          overflow: 'truncate',
        },
      },
      series: voteKeys.map((key) => ({
        type: 'bar' as const,
        name: VOTE_LABELS[key],
        stack: 'votes',
        barMaxWidth: 12,
        data: rows.map((r) => value(r, key)),
        itemStyle: { color: voteColor(key, dark), borderColor: surface, borderWidth: 1 },
        emphasis: { focus: 'series' as const },
      })),
    }
  }, [labelWidth, mode, rows, tokens, voteKeys])

  return (
    <ReactEChartsCore
      echarts={echarts}
      option={option}
      notMerge
      lazyUpdate
      className={cn('w-full', className)}
      style={{ height }}
      opts={{ renderer: 'canvas' }}
    />
  )
}
