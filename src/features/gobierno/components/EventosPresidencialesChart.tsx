import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { escapeHtml, formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { EventoPresidencial } from '@/types/gobierno'

function withAlpha(color: string, alpha: number): string {
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!match) return color
  return `rgba(${match[1]}, ${match[2]}, ${match[3]}, ${alpha})`
}

const CATEGORIES = ['Elecciones', 'Asunción'] as const

interface EventosPresidencialesChartProps {
  eventos: readonly EventoPresidencial[]
  className?: string
  height?: number
}

function categoryForTipo(tipo: string): (typeof CATEGORIES)[number] | null {
  if (tipo === 'elecciones') return 'Elecciones'
  if (tipo === 'asuncion') return 'Asunción'
  return null
}

interface ScatterPoint {
  value: [string, string]
  fecha: string
  evento: string
  categoria: string
}

export function EventosPresidencialesChart({
  eventos,
  className,
  height = 240,
}: EventosPresidencialesChartProps) {
  const tokens = useChartThemeTokens()

  const option = useMemo<EChartsOption>(() => {
    const sorted = [...eventos].sort((a, b) => a.fecha.localeCompare(b.fecha))
    const elecciones: ScatterPoint[] = []
    const asunciones: ScatterPoint[] = []

    for (const item of sorted) {
      const categoria = categoryForTipo(item.tipo)
      if (!categoria) continue
      const point: ScatterPoint = {
        value: [item.fecha, categoria],
        fecha: item.fecha,
        evento: item.evento,
        categoria,
      }
      if (categoria === 'Elecciones') elecciones.push(point)
      else asunciones.push(point)
    }

    return {
      animation: false,
      grid: { left: 78, right: 16, top: 28, bottom: 48 },
      legend: {
        top: 0,
        left: 0,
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
        formatter: (params: unknown) => {
          const p = params as { data?: ScatterPoint }
          const data = p.data
          if (!data) return ''
          return `${escapeHtml(formatDate(data.fecha))}<br/>${escapeHtml(data.evento)}`
        },
      },
      xAxis: {
        type: 'time',
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
          hideOverlap: true,
        },
        axisLine: { lineStyle: { color: tokens.border } },
        axisTick: { show: false },
        splitLine: { show: false },
      },
      yAxis: {
        type: 'category',
        data: [...CATEGORIES],
        axisLabel: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 } },
      },
      dataZoom: [
        {
          type: 'inside',
          xAxisIndex: 0,
          filterMode: 'none',
        },
        {
          type: 'slider',
          xAxisIndex: 0,
          filterMode: 'none',
          height: 16,
          bottom: 6,
          borderColor: tokens.border,
          backgroundColor: tokens.popover,
          fillerColor: withAlpha(tokens.chart1, 0.18),
          handleStyle: { color: tokens.chart1, borderColor: tokens.border },
          moveHandleStyle: { color: tokens.chart1 },
          brushSelect: false,
          textStyle: {
            color: tokens.muted,
            fontSize: 9,
            fontFamily: 'IBM Plex Mono, monospace',
          },
          dataBackground: {
            lineStyle: { color: tokens.border },
            areaStyle: { color: tokens.border },
          },
        },
      ],
      series: [
        {
          name: 'Elecciones',
          type: 'scatter',
          data: elecciones,
          symbolSize: 10,
          itemStyle: { color: tokens.chart2 },
        },
        {
          name: 'Asunción',
          type: 'scatter',
          data: asunciones,
          symbolSize: 10,
          itemStyle: { color: tokens.chart1 },
        },
      ],
    }
  }, [eventos, tokens])

  return (
    <div className={cn('w-full', className)} style={{ height }}>
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        style={{ height: '100%', width: '100%' }}
        notMerge
        opts={{ renderer: 'canvas' }}
        onChartReady={(chart) => {
          chart.getZr().off('contextmenu')
        }}
      />
    </div>
  )
}
