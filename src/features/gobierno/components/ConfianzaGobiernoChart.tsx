import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useMemo } from 'react'
import echarts, { type EChartsOption } from '@/lib/echarts'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { escapeHtml, formatDate, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { MandatoPeriodo } from '@/features/gobierno/lib/mandatos'
import type { ConfianzaGobiernoPunto } from '@/types/gobierno'

export type ConfianzaModo = 'cronologico' | 'alineado'

interface ConfianzaGobiernoChartProps {
  series: readonly ConfianzaGobiernoPunto[]
  mandatos: readonly MandatoPeriodo[]
  modo: ConfianzaModo
  height?: number
  className?: string
}

const BAND_COLORS = [
  'rgba(185, 28, 28, 0.13)',
  'rgba(71, 85, 105, 0.12)',
  'rgba(2, 132, 199, 0.14)',
  'rgba(3, 105, 161, 0.15)',
  'rgba(7, 89, 133, 0.16)',
  'rgba(202, 138, 4, 0.16)',
  'rgba(14, 165, 233, 0.13)',
  'rgba(126, 34, 206, 0.15)',
]

/** ICG time series, optionally aligned by presidential term. */
export function ConfianzaGobiernoChart({
  series,
  mandatos,
  modo,
  height = 360,
  className,
}: ConfianzaGobiernoChartProps) {
  const tokens = useChartThemeTokens()

  const option = useMemo<EChartsOption>(() => {
    const axis = {
      color: tokens.muted,
      fontSize: 10,
      fontFamily: 'IBM Plex Mono, monospace',
    }

    if (modo === 'alineado') {
      const aligned = mandatos
        .map((periodo) => {
          const puntos = series.filter(
            (item) => item.fecha >= periodo.inicioSerie && item.fecha <= periodo.finSerie,
          )
          return { periodo, puntos }
        })
        .filter((item) => item.puntos.length >= 3)
      const maxMeses = Math.max(0, ...aligned.map((item) => item.puntos.length))
      const categorias = Array.from({ length: maxMeses }, (_, i) => i)

      return {
        animation: false,
        grid: { left: 44, right: 16, top: 36, bottom: 36 },
        legend: {
          type: 'scroll',
          top: 0,
          left: 0,
          textStyle: { color: tokens.muted, fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' },
        },
        tooltip: {
          trigger: 'axis',
          backgroundColor: tokens.popover,
          borderColor: tokens.border,
          textStyle: { color: tokens.foreground, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' },
        },
        xAxis: {
          type: 'category',
          name: 'Mes del mandato',
          data: categorias,
          axisLabel: { ...axis, formatter: (value: string) => `M${value}` },
          axisLine: { lineStyle: { color: tokens.border } },
        },
        yAxis: {
          type: 'value',
          scale: true,
          axisLabel: {
            ...axis,
            formatter: (value: number) =>
              formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
          },
          splitLine: { lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 } },
        },
        series: aligned.map(({ periodo, puntos }, index) => ({
          name: periodo.etiqueta,
          type: 'line' as const,
          showSymbol: false,
          data: categorias.map((mes) => puntos[mes]?.valor ?? null),
          lineStyle: { width: 1.8 },
          itemStyle: { color: tokens[`chart${(index % 5) + 1}` as 'chart1'] },
        })),
      }
    }

    const fechas = series.map((item) => item.fecha)
    return {
      animation: false,
      grid: { left: 44, right: 16, top: 28, bottom: 48 },
      legend: {
        top: 0,
        left: 0,
        data: ['ICG'],
        textStyle: { color: tokens.muted, fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' },
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: { color: tokens.foreground, fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' },
        formatter: (params: unknown) => {
          const list = params as Array<{ dataIndex: number }>
          const idx = list[0]?.dataIndex ?? -1
          const current = series[idx]
          if (!current) return ''
          const mandato = mandatos.find(
            (p) => current.fecha >= p.inicioSerie && current.fecha <= p.finSerie,
          )
          const variacion = current.variacion * 100
          return [
            `<div>${escapeHtml(formatDate(current.fecha, 'MMMM yyyy'))}</div>`,
            `<div>ICG: <b>${formatNumber(current.valor, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</b></div>`,
            `<div>Variación: <b>${formatNumber(variacion, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</b></div>`,
            mandato
              ? `<div>${escapeHtml(mandato.nombre)}${mandato.partido ? ` · ${escapeHtml(mandato.partido)}` : ''}</div>`
              : '',
          ].join('')
        },
      },
      xAxis: {
        type: 'category',
        data: fechas,
        axisLabel: {
          ...axis,
          hideOverlap: true,
          formatter: (value: string) => formatDate(value, 'MM/yyyy'),
        },
        axisLine: { lineStyle: { color: tokens.border } },
      },
      yAxis: {
        type: 'value',
        scale: true,
        axisLabel: {
          ...axis,
          formatter: (value: number) =>
            formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
        },
        splitLine: { lineStyle: { color: tokens.border, type: 'dashed', opacity: 0.6 } },
      },
      dataZoom: [
        { type: 'inside', start: 0, end: 100 },
        { type: 'slider', height: 16, bottom: 6 },
      ],
      series: [
        {
          name: 'ICG',
          type: 'line',
          data: series.map((item) => item.valor),
          showSymbol: false,
          lineStyle: { width: 2, color: tokens.chart1 },
          itemStyle: { color: tokens.chart1 },
          areaStyle: { color: tokens.chart1, opacity: 0.12 },
          markArea: {
            silent: true,
            data: mandatos.map((periodo, index) => [
              {
                name: periodo.etiqueta,
                xAxis: periodo.inicioSerie,
                itemStyle: { color: BAND_COLORS[index % BAND_COLORS.length] },
                label: {
                  show: true,
                  position: 'insideTop',
                  color: tokens.muted,
                  fontSize: 10,
                  fontFamily: 'IBM Plex Mono, monospace',
                },
              },
              { xAxis: periodo.finSerie },
            ]),
          },
        },
      ],
    }
  }, [series, mandatos, modo, tokens])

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
