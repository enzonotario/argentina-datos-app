import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  MasonryZone,
  DashboardGridItem,
} from '@/components/layout/DashboardGrid'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Button } from '@/components/ui/button'
import { FiscalFlowSummary } from '@/features/gobierno/components/FiscalFlowSummary'
import { GobiernoSubnav } from '@/features/gobierno/components/GobiernoSubnav'
import { downloadCsv } from '@/features/gobierno/lib/csv'
import { useResultadoFiscal } from '@/hooks/gobierno'
import { formatCompact, formatDate, formatNumber } from '@/lib/format'
import { FISCAL_LABEL, FISCAL_SERIES, GOBIERNO_SOURCES } from '@/services/gobierno'

interface FiscalRow {
  date: string
  primario: number | null
  financiero: number | null
  intereses: number | null
}

export function PresupuestoPage() {
  const fiscal = useResultadoFiscal()

  const rows = useMemo<FiscalRow[]>(() => {
    if (!fiscal.data) return []
    const byDate = new Map<string, FiscalRow>()
    for (const p of fiscal.data.primario.points) {
      byDate.set(p.date, {
        date: p.date,
        primario: p.value,
        financiero: null,
        intereses: null,
      })
    }
    for (const p of fiscal.data.financiero.points) {
      const row = byDate.get(p.date) ?? {
        date: p.date,
        primario: null,
        financiero: null,
        intereses: null,
      }
      row.financiero = p.value
      byDate.set(p.date, row)
    }
    for (const p of fiscal.data.intereses?.points ?? []) {
      const row = byDate.get(p.date) ?? {
        date: p.date,
        primario: null,
        financiero: null,
        intereses: null,
      }
      row.intereses = p.value
      byDate.set(p.date, row)
    }
    return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date))
  }, [fiscal.data])

  const chartSeries = useMemo(() => {
    if (!fiscal.data) return []
    return [
      {
        id: 'primario',
        name: 'Resultado primario',
        type: 'bar' as const,
        data: fiscal.data.primario.points.slice(-48),
      },
      {
        id: 'financiero',
        name: 'Resultado financiero',
        type: 'bar' as const,
        data: fiscal.data.financiero.points.slice(-48),
      },
      {
        id: 'rolling',
        name: 'Primario acum. 12m',
        type: 'line' as const,
        data: fiscal.data.rollingPrimario12m.slice(-48),
      },
    ]
  }, [fiscal.data])

  const columns = useMemo<ColumnDef<FiscalRow>[]>(
    () => [
      {
        accessorKey: 'date',
        header: 'Fecha',
        cell: ({ getValue }) => (
          <span className="font-mono tabular-nums">{formatDate(getValue<string>())}</span>
        ),
      },
      {
        accessorKey: 'primario',
        header: 'Primario (M$)',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v, { maximumFractionDigits: 1 })
        },
      },
      {
        accessorKey: 'financiero',
        header: 'Financiero (M$)',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v, { maximumFractionDigits: 1 })
        },
      },
      {
        accessorKey: 'intereses',
        header: 'Intereses netos (M$)',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v, { maximumFractionDigits: 1 })
        },
      },
    ],
    [],
  )

  const meta = fiscal.data?.primario.meta

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div className="space-y-1">
          <h1 className="text-sm font-semibold tracking-tight">Presupuesto / resultado fiscal</h1>
          <p className="text-muted-foreground max-w-2xl text-xs">
            Proxy de ejecución presupuestaria vía IMIG ({FISCAL_LABEL}). No hay API CORS
            verificada del portal MECON de ejecución detallada.
          </p>
        </div>
        <GobiernoSubnav />
      </div>

      <DashboardGrid>
        <DashboardRow>
          <DashboardCell span={4}>
            <FiscalFlowSummary />
          </DashboardCell>
          <DashboardCell span={8}>
            <DashboardPanel
              title="Resultado primario y financiero"
              description={FISCAL_LABEL}
              loading={fiscal.isLoading}
              error={fiscal.isError ? 'No se pudieron cargar las series de datos.gob.ar' : null}
              empty={
                !fiscal.isLoading &&
                !fiscal.isError &&
                (fiscal.data?.primario.points.length ?? 0) === 0
              }
              sourceName={GOBIERNO_SOURCES.fiscal.name}
              sourceUrl={GOBIERNO_SOURCES.fiscal.url}
              updatedAt={fiscal.data?.updatedAt}
              actions={
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 font-mono text-[10px] uppercase"
                  disabled={!rows.length}
                  onClick={() =>
                    downloadCsv('resultado-fiscal-imig.csv', [
                      [
                        'fecha',
                        'resultado_primario_m_ars',
                        'resultado_financiero_m_ars',
                        'intereses_netos_m_ars',
                      ],
                      ...rows.map((r) => [
                        r.date,
                        r.primario?.toString() ?? '',
                        r.financiero?.toString() ?? '',
                        r.intereses?.toString() ?? '',
                      ]),
                    ])
                  }
                >
                  CSV
                </Button>
              }
            >
              {fiscal.data ? (
                <div className="space-y-2">
                  <div className="text-muted-foreground flex flex-wrap gap-4 font-mono text-[10px]">
                    <span>
                      Último primario:{' '}
                      {fiscal.data.lastPrimario
                        ? `${formatCompact(fiscal.data.lastPrimario.value)} M$ (${formatDate(fiscal.data.lastPrimario.date)})`
                        : '—'}
                    </span>
                    <span>
                      Último financiero:{' '}
                      {fiscal.data.lastFinanciero
                        ? `${formatCompact(fiscal.data.lastFinanciero.value)} M$ (${formatDate(fiscal.data.lastFinanciero.date)})`
                        : '—'}
                    </span>
                  </div>
                  <TimeSeriesChart series={chartSeries} height={260} />
                </div>
              ) : null}
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <MasonryZone>
          <DashboardGridItem colSpan={8}>
            <DashboardPanel
              title="Serie mensual"
              description="Valores en millones de pesos"
              loading={fiscal.isLoading}
              error={fiscal.isError ? 'Error de fuente' : null}
              empty={!fiscal.isLoading && !fiscal.isError && rows.length === 0}
              sourceName={GOBIERNO_SOURCES.fiscal.name}
              sourceUrl={GOBIERNO_SOURCES.fiscal.url}
              updatedAt={fiscal.data?.updatedAt}
            >
              <div className="max-h-[420px] overflow-auto">
                <DashboardTable
                  data={rows}
                  columns={columns}
                  initialSorting={[{ id: 'date', desc: true }]}
                />
              </div>
            </DashboardPanel>
          </DashboardGridItem>
          <DashboardGridItem colSpan={4}>
            <DashboardPanel
              title="Metadatos de fuente"
              description="Series de Tiempo · datos.gob.ar"
              loading={fiscal.isLoading}
              error={fiscal.isError ? 'Sin metadatos' : null}
              empty={!fiscal.isLoading && !fiscal.isError && !meta}
              sourceName={meta?.source ?? GOBIERNO_SOURCES.fiscal.name}
              updatedAt={meta?.endDate}
            >
              {meta ? (
                <dl className="space-y-2 font-mono text-[11px]">
                  <div>
                    <dt className="text-muted-foreground text-[10px] uppercase">Dataset</dt>
                    <dd>{meta.datasetTitle ?? 'IMIG'}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground text-[10px] uppercase">Unidad</dt>
                    <dd>{meta.units}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground text-[10px] uppercase">Frecuencia</dt>
                    <dd>{meta.frequency}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground text-[10px] uppercase">Cobertura</dt>
                    <dd>
                      {meta.startDate ? formatDate(meta.startDate) : '—'} →{' '}
                      {meta.endDate ? formatDate(meta.endDate) : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground text-[10px] uppercase">IDs</dt>
                    <dd className="break-all text-[10px] leading-relaxed">
                      primario: {FISCAL_SERIES.primario}
                      <br />
                      financiero: {FISCAL_SERIES.financiero}
                      <br />
                      intereses: {FISCAL_SERIES.intereses}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground text-[10px] uppercase">Nota</dt>
                    <dd className="font-sans text-[10px] leading-relaxed">
                      {meta.description ??
                        'Esquema Ahorro–Inversión–Financiamiento del Sector Público Nacional No Financiero.'}
                    </dd>
                  </div>
                </dl>
              ) : null}
            </DashboardPanel>
          </DashboardGridItem>
        </MasonryZone>
      </DashboardGrid>
    </div>
  )
}
