import { useMemo, useState } from 'react'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { FiscalFlowChart } from '@/features/gobierno/components/FiscalFlowChart'
import { useIngresosGastos } from '@/hooks/gobierno'
import { formatNumber } from '@/lib/format'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { API_BASE_URL, SERIES_API_URL } from '@/services/api'
import {
  IMIG_SERIES,
  PIB_NOMINAL_SERIES_ID,
  formatWindowLabel,
  trailing12Months,
} from '@/services/ingresos-gastos'

const FLOW_SOURCES = [
  {
    name: 'datos.gob.ar',
    url: `${SERIES_API_URL}?ids=${IMIG_SERIES.resultadoFinanciero}`,
  },
  {
    name: 'INDEC',
    url: `${SERIES_API_URL}?ids=${PIB_NOMINAL_SERIES_ID}`,
  },
  {
    name: 'ArgentinaDatos',
    url: `${API_BASE_URL}/cotizaciones/dolares/contadoconliqui`,
  },
]

export function FiscalFlowPanel({
  compact = false,
}: {
  /** Embed/minimal chrome (hide page-like heading scale a bit). */
  compact?: boolean
}) {
  const [endYm, setEndYm] = useState<string | null>(null)
  const flow = useIngresosGastos(endYm)

  const endOptions = useMemo(() => {
    const ends = flow.data?.availableEnds ?? []
    return [...ends].reverse()
  }, [flow.data])

  const gdpQuartersLabel = useMemo(() => {
    if (!flow.data?.gdp.quarters.length) return '—'
    return flow.data.gdp.quarters
      .map((q) => {
        const [y, m] = q.slice(0, 7).split('-')
        const qi = Math.floor((Number(m) - 1) / 3) + 1
        return `${y}-T${qi}`
      })
      .join(', ')
  }, [flow.data])

  return (
    <DashboardPanel
      title="Flujo fiscal"
      loading={flow.isLoading}
      error={flow.isError ? 'No se pudieron cargar series IMIG / CCL / PIB' : null}
      empty={!flow.isLoading && !flow.isError && !flow.data}
      contentClassName="pt-4 pb-4"
      sources={FLOW_SOURCES}
      updatedAt={flow.data?.updatedAt}
      updatedAtPattern="MMM yyyy"
    >
      {flow.data ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <h1
                className={
                  compact
                    ? 'font-mono text-base leading-tight font-semibold tracking-tight'
                    : 'font-mono text-lg leading-tight font-semibold tracking-tight sm:text-xl'
                }
              >
                Argentina · Ingresos y gastos nacionales
              </h1>
              <p className="text-muted-foreground font-mono text-[11px] sm:text-xs">
                Sector Público Nacional · Base caja · USDb · CCL promedio mensual
              </p>
            </div>
            <div
              className="flex shrink-0 items-center gap-2"
              {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
            >
              <span className="font-mono text-sm font-semibold tracking-tight sm:text-base">
                {flow.data.windowLabel}
              </span>
              {endOptions.length > 0 ? (
                <select
                  value={flow.data.endYm}
                  onChange={(e) => setEndYm(e.target.value)}
                  className="border-input bg-background text-foreground h-7 max-w-[10.5rem] rounded-md border px-1.5 font-mono text-[11px]"
                  aria-label="Ventana de 12 meses"
                >
                  {endOptions.map((ym) => {
                    const months = trailing12Months(ym)
                    return (
                      <option key={ym} value={ym}>
                        {formatWindowLabel(months[0]!, ym)}
                      </option>
                    )
                  })}
                </select>
              ) : null}
            </div>
          </div>

          <FiscalFlowChart
            ingresos={flow.data.ingresos}
            gastos={flow.data.gastos}
            totals={flow.data.totals}
          />
          <div className="text-muted-foreground space-y-1.5 border-t pt-3 font-mono text-[10px] leading-relaxed">
            <p>
              % PBI = fila ARS 12m / PBI nominal ARS (promedio de los 4 trimestres más
              recientes: {gdpQuartersLabel}; serie {flow.data.gdp.seriesId};{' '}
              {formatNumber(flow.data.gdp.arsMillones, {
                maximumFractionDigits: 0,
              })}{' '}
              M$ anuales equiv.). La serie trimestral está en niveles anuales; no se suman
              los 4T. Cifras redondeadas.
            </p>
            <p>
              ¹ Contributivas. ² Universales y familiares. ³ Capital, transferencias
              corrientes a provincias y otros gastos corrientes.
            </p>
            <p>
              Fuentes: Secretaría de Hacienda — IMIG (datos.gob.ar); cotización CCL
              (ArgentinaDatos); PBI precios corrientes (INDEC / datos.gob.ar).{' '}
              {flow.data.unitsNote}
            </p>
            {!flow.data.sanityCheck.ok ? (
              <p className="text-amber-700 dark:text-amber-400">
                Aviso: ingresos − gastos difiere del resultado financiero IMIG en{' '}
                {formatNumber(flow.data.sanityCheck.diffArsM, {
                  maximumFractionDigits: 1,
                })}{' '}
                M$.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </DashboardPanel>
  )
}
