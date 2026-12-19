import { useMemo, useState } from 'react'
import {
  TimeSeriesChart,
  type TimeSeriesSeries,
} from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import {
  acumuladaToIndex,
  buildInflacionPresidenteSeries,
  indexToAcumulada,
  inflacionPresidenteSeriesDesde1983,
  lastNInflacionPresidenteSeries,
} from '@/features/economia/lib/inflacion-presidentes'
import { useInflacionMensual } from '@/hooks/economia'
import { usePresidentes } from '@/hooks/gobierno'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { escapeHtml, formatDate, formatNumber } from '@/lib/format'
import { ECONOMIA_SOURCES } from '@/services/economia'

export const INFLACION_ACUMULADA_PRESIDENTES_PANEL_KEY = 'inflacion-acumulada-presidentes'

const VIEW_TABS = [
  { id: 'last4', label: 'Últimos 4' },
  { id: 'desde1983', label: 'Desde 1983' },
] as const

type ViewId = (typeof VIEW_TABS)[number]['id']

const EXTRA_LINE_COLORS_LIGHT = [
  '#0f766e',
  '#0369a1',
  '#a16207',
  '#be123c',
  '#6d28d9',
  '#3f6212',
  '#c2410c',
  '#334155',
]
const EXTRA_LINE_COLORS_DARK = [
  '#2dd4bf',
  '#38bdf8',
  '#fbbf24',
  '#fb7185',
  '#c4b5fd',
  '#a3e635',
  '#fb923c',
  '#94a3b8',
]

function isDarkTheme(): boolean {
  return (
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  )
}

function formatAcumulada(value: number, compact = false): string {
  const abs = Math.abs(value)
  if (compact && abs >= 1_000_000) {
    return `${formatNumber(value / 1_000_000, { maximumFractionDigits: 1 })} M %`
  }
  if (compact && abs >= 10_000) {
    return `${formatNumber(value / 1_000, { maximumFractionDigits: 0 })} mil %`
  }
  const digits = abs >= 100 ? 1 : 2
  return `${formatNumber(value, { maximumFractionDigits: digits })} %`
}

/** Price-index log axis starts at 1 (0 %) so ticks never fall below the term start. */
function logIndexExtent(values: number[]): { min: number; max: number } {
  const finite = values.filter((value) => Number.isFinite(value) && value > 0)
  const dataMax = finite.length ? Math.max(...finite, 1) : 10
  const min = 1
  let max = 10 ** Math.ceil(Math.log10(Math.max(dataMax, min * 10)) - 1e-12)
  if (max <= min) max = min * 10
  return { min, max }
}

function isPowerOfTen(value: number): boolean {
  if (!Number.isFinite(value) || value <= 0) return false
  const exp = Math.log10(value)
  return Math.abs(exp - Math.round(exp)) < 1e-6
}

/** Log-axis ticks as Spanish price multipliers: "0 %", "×10", "×1.000". */
function formatLogPriceTick(index: number): string {
  if (!isPowerOfTen(index)) return ''
  if (Math.abs(index - 1) < 1e-9) return '0 %'
  if (index < 1) return ''
  return `×${formatNumber(index, { maximumFractionDigits: 0 })}`
}

function formatPriceMultiplier(index: number): string {
  if (!Number.isFinite(index)) return '—'
  const digits = index >= 100 ? 0 : 2
  return `×${formatNumber(index, { maximumFractionDigits: digits })}`
}

export function InflacionAcumuladaPresidentesPanel() {
  const [view, setView] = useState<ViewId>('last4')
  const inflacion = useInflacionMensual()
  const presidentes = usePresidentes()
  const tokens = useChartThemeTokens()
  const dark = isDarkTheme()
  const logScale = view === 'desde1983'

  const allSeries = useMemo(
    () =>
      buildInflacionPresidenteSeries(inflacion.data ?? [], presidentes.data?.list ?? []),
    [inflacion.data, presidentes.data],
  )

  const visible = useMemo(() => {
    if (view === 'desde1983') return inflacionPresidenteSeriesDesde1983(allSeries)
    return lastNInflacionPresidenteSeries(allSeries, 4)
  }, [allSeries, view])

  const palette = useMemo(
    () => [
      tokens.chart1,
      tokens.chart2,
      tokens.chart3,
      tokens.chart4,
      tokens.chart5,
      ...(dark ? EXTRA_LINE_COLORS_DARK : EXTRA_LINE_COLORS_LIGHT),
    ],
    [tokens, dark],
  )

  const pointMeta = useMemo(() => {
    const map = new Map<
      string,
      { monthsInOffice: number; acumulada: number; etiqueta: string }
    >()
    for (const serie of visible) {
      for (const point of serie.points) {
        map.set(`${serie.etiqueta}|${point.date}`, {
          monthsInOffice: point.monthsInOffice,
          acumulada: point.acumulada,
          etiqueta: serie.etiqueta,
        })
      }
    }
    return map
  }, [visible])

  const series = useMemo<TimeSeriesSeries[]>(
    () =>
      visible.map((serie, index) => ({
        id: serie.id,
        name: serie.etiqueta,
        type: 'line' as const,
        color: palette[index % palette.length],
        lineWidth: 2,
        data: serie.points.map((point) => ({
          date: point.date,
          value: logScale ? acumuladaToIndex(point.acumulada) : point.acumulada,
        })),
      })),
    [visible, palette, logScale],
  )

  const seriesEndImages = useMemo(() => {
    const urls: Record<string, string> = {}
    for (const serie of visible) {
      if (serie.imagen) urls[serie.etiqueta] = serie.imagen
    }
    return urls
  }, [visible])

  const logExtent = useMemo(() => {
    if (!logScale) return null
    return logIndexExtent(series.flatMap((item) => item.data.map((point) => point.value)))
  }, [logScale, series])

  const lastFecha =
    (inflacion.data ?? [])[(inflacion.data?.length ?? 0) - 1]?.fecha ?? undefined

  const loading = inflacion.isLoading || presidentes.isLoading
  const error =
    inflacion.isError || presidentes.isError
      ? 'No se pudo cargar la inflación acumulada por presidente'
      : null
  const empty = !loading && !error && visible.length === 0

  const description = logScale
    ? 'Desde 1983, en escala logarítmica de precios.'
    : 'Acumulada de cada mandato, desde 0 %.'

  return (
    <DashboardPanel
      title="Inflación acumulada por presidente"
      panelKey={INFLACION_ACUMULADA_PRESIDENTES_PANEL_KEY}
      description={description}
      tabs={[...VIEW_TABS]}
      activeTab={view}
      onTabChange={(id) => setView(id as ViewId)}
      loading={loading}
      error={error}
      empty={empty}
      sourceName={ECONOMIA_SOURCES.inflacion.agency}
      sourceUrl={ECONOMIA_SOURCES.inflacion.url}
      updatedAt={lastFecha}
      contentClassName="p-2"
    >
      {visible.length > 0 ? (
        <TimeSeriesChart
          series={series}
          height={logScale ? 440 : 380}
          unionDates
          yMin={logScale ? 1 : 0}
          yMax={logScale ? logExtent?.max : undefined}
          yScale={logScale ? 'log' : 'value'}
          yAxisName={
            logScale ? 'Precios (veces, eje log)' : 'Inflación acumulada %'
          }
          yAxisFormatter={logScale ? formatLogPriceTick : undefined}
          xAxisYearLabels
          seriesEndImages={seriesEndImages}
          seriesEndValueLabels={visible.length <= 6}
          seriesEndValueLabelsFit={!logScale}
          seriesEndImageSpread={!logScale}
          formatValue={(value) =>
            formatAcumulada(logScale ? indexToAcumulada(value) : value, logScale)
          }
          tooltipFormatter={(date, items) => {
            const rows = items
              .map((item) => {
                const meta = pointMeta.get(`${item.seriesName}|${date}`)
                const acumulada =
                  meta?.acumulada ??
                  (logScale ? indexToAcumulada(item.value) : item.value)
                const multiplier = formatPriceMultiplier(acumuladaToIndex(acumulada))
                const months = meta?.monthsInOffice
                const monthsLabel =
                  months == null
                    ? ''
                    : ` · ${formatNumber(months, { maximumFractionDigits: 0 })} ${
                        months === 1 ? 'mes' : 'meses'
                      } en el cargo`
                return `<div>${escapeHtml(item.seriesName)}: ${escapeHtml(
                  formatAcumulada(acumulada),
                )} · ${escapeHtml(multiplier)}${escapeHtml(monthsLabel)}</div>`
              })
              .join('')
            return `<div>${escapeHtml(formatDate(date, 'MMM yyyy'))}</div>${rows}`
          }}
        />
      ) : null}
    </DashboardPanel>
  )
}
