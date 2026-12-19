import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { usePlazoFijoPrecancelable } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import {
  FINANZAS_ENDPOINTS,
  toPlazoFijoPrecancelableRows,
} from '@/services/finanzas'
import type { PlazoFijoPrecancelableRow } from '@/types/finanzas'

export const PLAZO_FIJO_PRECANCELABLE_PANEL_KEY = 'plazo-fijo-precancelable'

/** Bank offers for cancellable ARS time deposits. */
export function PlazoFijoPrecancelablePanel() {
  const query = usePlazoFijoPrecancelable()
  const rows = useMemo(
    () => toPlazoFijoPrecancelableRows(query.data ?? []),
    [query.data],
  )
  const barItems = useMemo(
    () =>
      rows
        .filter((r) => r.tnaPercent != null)
        .map((r) => ({
          label: `${r.entidad} · ${r.plazoLabel}`,
          value: r.tnaPercent as number,
        })),
    [rows],
  )

  const columns = useMemo<ColumnDef<PlazoFijoPrecancelableRow>[]>(
    () => [
      { accessorKey: 'entidad', header: 'Entidad' },
      { accessorKey: 'plazoLabel', header: 'Plazo' },
      {
        accessorKey: 'tnaPercent',
        header: 'TNA %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'teaPercent',
        header: 'TEA %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'tnaPrecancelPercent',
        header: 'TNA precancel. %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Plazo fijo precancelable"
      panelKey={PLAZO_FIJO_PRECANCELABLE_PANEL_KEY}
      description="TNA y TEA al vencimiento y en precancelación"
      loading={query.isLoading}
      error={query.isError ? 'No se pudo cargar plazo fijo precancelable' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.plazoFijoPrecancelable}
    >
      {rows.length > 0 ? (
        <div className="space-y-3">
          <HorizontalBarChart
            items={barItems}
            unit="%"
            height={Math.max(180, barItems.length * 22 + 40)}
            labelWidth={280}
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
