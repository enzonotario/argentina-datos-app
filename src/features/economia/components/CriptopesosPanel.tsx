import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useCriptopesos } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import { FINANZAS_ENDPOINTS, toCriptopesoRows } from '@/services/finanzas'
import type { CriptopesoRow } from '@/types/finanzas'

export const CRIPTOPESOS_PANEL_KEY = 'criptopesos'

/** Tokenized peso yields by issuer. */
export function CriptopesosPanel() {
  const query = useCriptopesos()
  const rows = useMemo(() => toCriptopesoRows(query.data ?? []), [query.data])
  const barItems = useMemo(
    () =>
      rows.map((r) => ({
        label: `${r.entidad} · ${r.token}`,
        value: r.tnaPercent,
      })),
    [rows],
  )

  const columns = useMemo<ColumnDef<CriptopesoRow>[]>(
    () => [
      { accessorKey: 'entidad', header: 'Entidad' },
      { accessorKey: 'token', header: 'Token' },
      {
        accessorKey: 'tnaPercent',
        header: 'TNA %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Criptopesos"
      panelKey={CRIPTOPESOS_PANEL_KEY}
      description="TNA de tokens en pesos por entidad"
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar los criptopesos' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.criptopesos}
    >
      {rows.length > 0 ? (
        <div className="space-y-3">
          <HorizontalBarChart
            items={barItems}
            unit="%"
            height={Math.max(160, barItems.length * 28 + 40)}
            labelWidth={180}
          />
          <DashboardTable
            data={rows}
            columns={columns}
            initialSorting={[{ id: 'tnaPercent', desc: true }]}
          />
        </div>
      ) : null}
    </DashboardPanel>
  )
}
