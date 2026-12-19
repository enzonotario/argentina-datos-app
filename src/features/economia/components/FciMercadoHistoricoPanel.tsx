import { useMemo, useState } from 'react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { useFciMercadoHistorico } from '@/hooks/economia'
import { formatCompact } from '@/lib/format'
import {
  FCI_CATEGORIA_LABELS,
  FINANZAS_ENDPOINTS,
} from '@/services/finanzas'
import { FCI_CATEGORIAS, type FciCategoria } from '@/types/finanzas'

export const FCI_MERCADO_HISTORICO_PANEL_KEY = 'fci-mercado-historico'

const SERIES_TABS = [
  { id: 'total', label: 'Total' },
  ...FCI_CATEGORIAS.filter((c) => c !== 'otros').map((id) => ({
    id,
    label: FCI_CATEGORIA_LABELS[id],
  })),
]

/** Industry AUM history for mutual funds. */
export function FciMercadoHistoricoPanel() {
  const [serie, setSerie] = useState<string>('total')
  const query = useFciMercadoHistorico()
  const puntos = useMemo(() => query.data?.puntos ?? [], [query.data])

  const series = useMemo(() => {
    const data = puntos
      .map((p) => {
        const value =
          serie === 'total'
            ? p.patrimonio
            : p.byType?.[serie as FciCategoria]?.patrimonio
        if (value == null || !Number.isFinite(value)) return null
        return { date: p.fecha, value }
      })
      .filter((p): p is { date: string; value: number } => p != null)
    return [
      {
        id: serie,
        name: serie === 'total' ? 'Patrimonio total' : FCI_CATEGORIA_LABELS[serie as FciCategoria],
        type: 'area' as const,
        data,
      },
    ]
  }, [puntos, serie])

  const lastFecha = puntos.at(-1)?.fecha

  return (
    <DashboardPanel
      title="FCI · patrimonio histórico"
      panelKey={FCI_MERCADO_HISTORICO_PANEL_KEY}
      description="Patrimonio administrado de la industria"
      tabs={SERIES_TABS}
      activeTab={serie}
      onTabChange={setSerie}
      loading={query.isLoading}
      error={query.isError ? 'No se pudo cargar el histórico de FCI' : null}
      empty={!query.isLoading && !query.isError && series[0]!.data.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.fciMercadoHistorico}
      updatedAt={query.data?.fechaActualizacion ?? lastFecha}
      updatedAtPattern="dd/MM HH:mm"
    >
      <TimeSeriesChart
        series={series}
        height={240}
        showLegend={false}
        formatValue={formatCompact}
      />
    </DashboardPanel>
  )
}
