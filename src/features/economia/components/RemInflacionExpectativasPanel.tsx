import { useMemo } from 'react'
import { TimeSeriesChart, type TimeSeriesSeries } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { useRemInflacionExpectativas } from '@/hooks/economia'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { REM_IPC_INDICADOR, remValue } from '@/services/rem'

export const REM_INFLACION_EXPECTATIVAS_PANEL_KEY = 'rem-inflacion-expectativas'

/** Amber/gold family from the old docs chart; sampled oldest → newest. */
const REM_AMBER_LIGHT = [
  '#E4B83A',
  '#E2B94F',
  '#E0B94A',
  '#E0B12D',
  '#D9A520',
  '#D8A33B',
  '#D6A419',
  '#D4A017',
  '#C99314',
  '#C68A00',
  '#B8870D',
] as const

/**
 * Brighter golds for the dark canvas. Oldest stays a muted amber; newest is
 * the strongest, most luminous tone so it still reads as “latest”.
 */
const REM_AMBER_DARK = [
  '#C9A227',
  '#D4A017',
  '#D8A33B',
  '#D9A520',
  '#E0B12D',
  '#E0B94A',
  '#E2B94F',
  '#E4B83A',
  '#EBC85A',
  '#F0D06A',
  '#F6DC84',
] as const

const REM_OPACITY_OLDEST = 0.55
const REM_OPACITY_NEWEST = 0.95

function monthKey(value: string | null | undefined): string | null {
  if (!value) return null
  return value.slice(0, 7)
}

function monthIso(key: string): string {
  return `${key}-01`
}

function isDarkTheme(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark')
  )
}

function remAmberColor(index: number, count: number, dark: boolean): string {
  const palette = dark ? REM_AMBER_DARK : REM_AMBER_LIGHT
  if (count <= 1) return palette[palette.length - 1]!
  const t = index / (count - 1)
  const pos = Math.round(t * (palette.length - 1))
  return palette[pos]!
}

function remOpacity(index: number, count: number): number {
  if (count <= 1) return REM_OPACITY_NEWEST
  const t = index / (count - 1)
  return REM_OPACITY_OLDEST + t * (REM_OPACITY_NEWEST - REM_OPACITY_OLDEST)
}

/** Observed monthly CPI vs the last REM inflation expectation paths. */
export function RemInflacionExpectativasPanel() {
  const query = useRemInflacionExpectativas()
  const tokens = useChartThemeTokens()
  const dark = isDarkTheme()

  const series = useMemo<TimeSeriesSeries[]>(() => {
    const inflacion = query.data?.inflacion ?? []
    const reports = query.data?.reports ?? []
    const earliest = reports[0]?.period.label
    const actual: TimeSeriesSeries = {
      id: 'inflacion-real',
      name: 'Inflación real',
      type: 'line',
      color: tokens.chart1,
      lineWidth: 3,
      showSymbol: true,
      symbolSize: 7,
      z: 20,
      data: inflacion
        .map((p) => {
          const key = monthKey(p.fecha)
          if (!key) return null
          if (earliest && key < earliest) return null
          return { date: monthIso(key), value: p.valor }
        })
        .filter((p): p is { date: string; value: number } => p != null),
    }

    const remSeries: TimeSeriesSeries[] = reports.map(({ period, rows }) => {
      const data = rows
        .filter(
          (row) =>
            row.indicador === REM_IPC_INDICADOR &&
            row.muestra === 'todos' &&
            row.periodoTipo === 'mensual' &&
            row.periodoDesde &&
            monthKey(row.periodoDesde)! > period.label &&
            remValue(row) != null,
        )
        .map((row) => ({
          date: monthIso(monthKey(row.periodoDesde)!),
          value: remValue(row)!,
        }))
        .sort((a, b) => a.date.localeCompare(b.date))
      return {
        id: `rem-${period.label}`,
        name: `REM ${period.label}`,
        type: 'line' as const,
        data,
      }
    })

    const visibleRem = remSeries.filter((s) => s.data.length > 0)
    const styledRem = visibleRem.map((s, index) => ({
      ...s,
      color: remAmberColor(index, visibleRem.length, dark),
      lineWidth: 2,
      lineOpacity: remOpacity(index, visibleRem.length),
      showSymbol: false,
      z: index + 1,
    }))

    return [actual, ...styledRem]
  }, [query.data, tokens.chart1, dark])

  const empty =
    !query.isLoading &&
    !query.isError &&
    series.every((s) => s.data.length === 0)

  return (
    <DashboardPanel
      title="Inflación: expectativas versus realidad"
      panelKey={REM_INFLACION_EXPECTATIVAS_PANEL_KEY}
      description="IPC mensual observado y expectativas de los últimos informes REM. Se usa la mediana; si falta, el promedio."
      loading={query.isLoading}
      error={
        query.isError ? 'No se pudo cargar la comparación inflación vs REM' : null
      }
      empty={empty}
      sourceName={query.data?.source.name}
      sourceUrl={query.data?.source.url}
      updatedAt={query.data?.updatedAt ?? undefined}
    >
      {series.some((s) => s.data.length > 0) ? (
        <TimeSeriesChart series={series} height={360} unionDates yMin={0} />
      ) : null}
    </DashboardPanel>
  )
}
