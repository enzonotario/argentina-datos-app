import { useMemo } from 'react'
import { TimeSeriesChart, type TimeSeriesSeries } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { useRemInflacionExpectativas } from '@/hooks/economia'
import { REM_IPC_INDICADOR, remValue } from '@/services/rem'

export const REM_INFLACION_EXPECTATIVAS_PANEL_KEY = 'rem-inflacion-expectativas'

function monthKey(value: string | null | undefined): string | null {
  if (!value) return null
  return value.slice(0, 7)
}

function monthIso(key: string): string {
  return `${key}-01`
}

/** Observed monthly CPI vs the last REM inflation expectation paths. */
export function RemInflacionExpectativasPanel() {
  const query = useRemInflacionExpectativas()

  const series = useMemo<TimeSeriesSeries[]>(() => {
    const inflacion = query.data?.inflacion ?? []
    const reports = query.data?.reports ?? []
    const earliest = reports[0]?.period.label
    const actual: TimeSeriesSeries = {
      id: 'inflacion-real',
      name: 'Inflación real',
      type: 'line',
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

    return [actual, ...remSeries.filter((s) => s.data.length > 0)]
  }, [query.data])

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
        <TimeSeriesChart series={series} height={360} unionDates />
      ) : null}
    </DashboardPanel>
  )
}
