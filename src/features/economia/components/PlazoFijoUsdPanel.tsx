import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { usePlazoFijoUsd } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import { FINANZAS_ENDPOINTS, toPlazoFijoUsdRows } from '@/services/finanzas'
import type { PlazoFijoUsdRow } from '@/types/finanzas'

export const PLAZO_FIJO_USD_PANEL_KEY = 'plazo-fijo-usd'

/** USD time-deposit offers by bank and tenor. */
export function PlazoFijoUsdPanel() {
  const query = usePlazoFijoUsd()
  const rows = useMemo(
    () => toPlazoFijoUsdRows(query.data ?? []),
    [query.data],
  )

  const columns = useMemo<ColumnDef<PlazoFijoUsdRow>[]>(
    () => [
      { accessorKey: 'entidad', header: 'Entidad' },
      { accessorKey: 'plazoLabel', header: 'Plazo' },
      {
        accessorKey: 'canal',
        header: 'Canal',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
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
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Plazo fijo en dólares"
      panelKey={PLAZO_FIJO_USD_PANEL_KEY}
      description="TNA y TEA por entidad y tramo de plazo"
      loading={query.isLoading}
      error={query.isError ? 'No se pudo cargar plazo fijo en dólares' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.plazoFijoUsd}
    >
      <div className="max-h-[22rem] overflow-y-auto">
        <DashboardTable
          data={rows}
          columns={columns}
          initialSorting={[{ id: 'tnaPercent', desc: true }]}
        />
      </div>
    </DashboardPanel>
  )
}
