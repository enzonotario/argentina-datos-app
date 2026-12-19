import { useMemo, useState } from 'react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { PanelNativeSelect } from '@/features/economia/components/PanelNativeSelect'
import { useFciFondos, useFciHistorico } from '@/hooks/economia'
import { FINANZAS_ENDPOINTS, toFciFondoRows } from '@/services/finanzas'

export const FCI_FONDO_HISTORICO_PANEL_KEY = 'fci-fondo-historico'

/** Share-price history for a selected fund (`/fci/fondos/{nombre}/historico`). */
export function FciFondoHistoricoPanel() {
  const fondosQ = useFciFondos()
  const options = useMemo(() => {
    const rows = toFciFondoRows(fondosQ.data?.fondos ?? [])
    const seen = new Set<string>()
    const out: { id: string; label: string }[] = []
    for (const row of rows) {
      if (!row.slug || seen.has(row.slug)) continue
      seen.add(row.slug)
      out.push({ id: row.slug, label: row.nombre })
      if (out.length >= 80) break
    }
    return out
  }, [fondosQ.data])

  const [slug, setSlug] = useState<string | null>(null)
  const selected =
    slug && options.some((o) => o.id === slug) ? slug : (options[0]?.id ?? null)
  const historicoQ = useFciHistorico(selected)

  const series = useMemo(() => {
    const points = (historicoQ.data?.historico ?? [])
      .filter((p) => p.valorCuotaparte != null)
      .map((p) => ({ date: p.fecha, value: p.valorCuotaparte as number }))
    if (!points.length) return []
    return [
      {
        id: 'vcp',
        name: historicoQ.data?.nombre ?? 'Valor cuotaparte',
        type: 'line' as const,
        data: points,
      },
    ]
  }, [historicoQ.data])

  const loading = fondosQ.isLoading || (Boolean(selected) && historicoQ.isLoading)
  const error = fondosQ.isError || historicoQ.isError

  return (
    <DashboardPanel
      title="Histórico de fondo"
      panelKey={FCI_FONDO_HISTORICO_PANEL_KEY}
      description={historicoQ.data?.nombre ?? 'Valor de cuotaparte'}
      actions={
        selected ? (
          <PanelNativeSelect
            id="fci-fondo-historico"
            label="Fondo"
            value={selected}
            onChange={setSlug}
            options={options}
          />
        ) : null
      }
      loading={loading}
      error={error ? 'No se pudo cargar el histórico del fondo' : null}
      empty={!loading && !error && series.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={
        selected
          ? FINANZAS_ENDPOINTS.fciFondoHistorico(selected)
          : FINANZAS_ENDPOINTS.fciFondos
      }
      updatedAt={historicoQ.data?.fechaActualizacion}
      updatedAtPattern="dd/MM HH:mm"
    >
      <TimeSeriesChart series={series} height={240} showLegend={false} />
    </DashboardPanel>
  )
}
