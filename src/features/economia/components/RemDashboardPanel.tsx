import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useRemCatalog, useRemMes, useRemUltimo } from '@/hooks/economia'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { formatNumber } from '@/lib/format'
import {
  REM_IPC_INDICADOR,
  REM_KPI_ORDER,
  remLatest,
  remPeriodsFromCatalog,
  remSerie,
  remShortName,
  remTodos,
} from '@/services/rem'
import type { RemFila } from '@/types/rem'

export const REM_DASHBOARD_PANEL_KEY = 'rem-dashboard'

interface RemDetailRow {
  indicador: string
  tipo: string
  periodo: string
  promedio: number | null
  mediana: number | null
  minimo: number | null
  maximo: number | null
  participantes: number | null
  unidad: string
}

function formatRem(value: number | null): string {
  if (value == null) return '—'
  return formatNumber(value)
}

/**
 * Latest or historical REM report dashboard.
 * Covers both `GET /finanzas/rem/ultimo` and `GET /finanzas/rem/{año}/{mes}`.
 */
export function RemDashboardPanel() {
  const catalog = useRemCatalog()
  const periods = remPeriodsFromCatalog(catalog.data?.paths ?? [])
  const [selected, setSelected] = useState('ultimo')
  const ultimo = useRemUltimo()
  const month = selected === 'ultimo' ? null : selected
  const [year, mm] = month ? month.split('-') : [null, null]
  const historico = useRemMes(year ?? null, mm ?? null)

  const active = selected === 'ultimo' ? ultimo : historico
  const rows = useMemo(() => active.data?.rows ?? [], [active.data])
  const informe = active.data?.informe
  const fecha = active.data?.fecha

  const kpis = useMemo(() => {
    return REM_KPI_ORDER.map((indicador) => {
      const row = remLatest(rows, indicador)
      if (!row || row.promedio == null) return null
      return {
        key: indicador,
        title: remShortName(indicador),
        value: row.promedio,
        unidad: row.unidad ?? '',
        periodo: `${row.periodo} · ${row.periodoTipo}`,
      }
    }).filter((item): item is NonNullable<typeof item> => item != null)
  }, [rows])

  const ipcSeries = useMemo(() => {
    const serie = remSerie(rows, REM_IPC_INDICADOR, 'mensual')
    return [
      {
        id: 'promedio',
        name: 'Promedio',
        type: 'line' as const,
        data: serie
          .filter((r) => r.periodoDesde && r.promedio != null)
          .map((r) => ({ date: r.periodoDesde!, value: r.promedio! })),
      },
      {
        id: 'minimo',
        name: 'Mínimo',
        type: 'line' as const,
        data: serie
          .filter((r) => r.periodoDesde && r.minimo != null)
          .map((r) => ({ date: r.periodoDesde!, value: r.minimo! })),
      },
      {
        id: 'maximo',
        name: 'Máximo',
        type: 'line' as const,
        data: serie
          .filter((r) => r.periodoDesde && r.maximo != null)
          .map((r) => ({ date: r.periodoDesde!, value: r.maximo! })),
      },
    ]
  }, [rows])

  const detailRows = useMemo<RemDetailRow[]>(() => {
    const preferidos = [...REM_KPI_ORDER, 'Precios minoristas (IPC núcleo-Nacional; INDEC)', 'Exportaciones', 'Importaciones']
    const best = new Map<string, RemFila>()
    for (const row of remTodos(rows)) {
      if (!preferidos.includes(row.indicador as (typeof preferidos)[number])) continue
      const key = `${row.indicador}||${row.periodoTipo}`
      const prev = best.get(key)
      if (!prev || (row.periodoDesde || '') > (prev.periodoDesde || '')) {
        best.set(key, row)
      }
    }
    return [...best.values()]
      .sort((a, b) => {
        const ai = preferidos.indexOf(a.indicador as (typeof preferidos)[number])
        const bi = preferidos.indexOf(b.indicador as (typeof preferidos)[number])
        if (ai !== bi) return ai - bi
        return a.periodoTipo.localeCompare(b.periodoTipo)
      })
      .map((r) => ({
        indicador: remShortName(r.indicador),
        tipo: r.periodoTipo,
        periodo: r.periodo,
        promedio: r.promedio ?? null,
        mediana: r.mediana ?? null,
        minimo: r.minimo ?? null,
        maximo: r.maximo ?? null,
        participantes: r.participantes ?? null,
        unidad: r.unidad ?? '',
      }))
  }, [rows])

  const columns = useMemo<ColumnDef<RemDetailRow>[]>(
    () => [
      { accessorKey: 'indicador', header: 'Indicador' },
      { accessorKey: 'tipo', header: 'Tipo' },
      { accessorKey: 'periodo', header: 'Período' },
      {
        accessorKey: 'promedio',
        header: 'Promedio',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatRem(getValue<number | null>()),
      },
      {
        accessorKey: 'mediana',
        header: 'Mediana',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatRem(getValue<number | null>()),
      },
      {
        accessorKey: 'minimo',
        header: 'Mín',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatRem(getValue<number | null>()),
      },
      {
        accessorKey: 'maximo',
        header: 'Máx',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatRem(getValue<number | null>()),
      },
      {
        accessorKey: 'participantes',
        header: 'Participantes',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v, { maximumFractionDigits: 0 })
        },
      },
      { accessorKey: 'unidad', header: 'Unidad' },
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Dashboard REM"
      panelKey={REM_DASHBOARD_PANEL_KEY}
      description={
        informe
          ? `Informe ${informe}${fecha ? ` · ${fecha}` : ''}`
          : 'Expectativas de mercado del último informe o de un mes histórico'
      }
      loading={active.isLoading || catalog.isLoading}
      error={active.isError ? 'No se pudieron cargar las expectativas REM' : null}
      empty={!active.isLoading && !active.isError && rows.length === 0}
      sourceName={active.data?.source.name}
      sourceUrl={active.data?.source.url}
      updatedAt={fecha ?? undefined}
      actions={
        <label
          className="text-muted-foreground flex items-center gap-1.5 font-mono text-[10px] uppercase"
          {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
        >
          Período
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="border-border bg-background text-foreground h-6 rounded-sm border px-1.5 font-mono text-[11px]"
          >
            <option value="ultimo">Último</option>
            {periods.map((p) => (
              <option key={p.label} value={p.label}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      }
    >
      {rows.length > 0 ? (
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {kpis.map((item) => (
              <div key={item.key} className="border-border rounded-sm border px-2 py-1.5">
                <div className="text-muted-foreground font-mono text-[10px] uppercase">
                  {item.title}
                </div>
                <div className="text-sm font-semibold tabular-nums">
                  {formatNumber(item.value)}
                  {item.unidad ? (
                    <span className="text-muted-foreground ml-1 text-[10px] font-normal">
                      {item.unidad}
                    </span>
                  ) : null}
                </div>
                <div className="text-muted-foreground font-mono text-[10px]">
                  {item.periodo}
                </div>
              </div>
            ))}
          </div>
          {ipcSeries[0]!.data.length > 0 ? (
            <TimeSeriesChart series={ipcSeries} height={220} />
          ) : null}
          <DashboardTable data={detailRows} columns={columns} />
        </div>
      ) : null}
    </DashboardPanel>
  )
}
