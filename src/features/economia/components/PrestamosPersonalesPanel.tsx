import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { usePrestamosPersonales } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import {
  FINANZAS_ENDPOINTS,
  toPrestamoPersonalRows,
} from '@/services/finanzas'
import type { PrestamoPersonalRow } from '@/types/finanzas'

export const PRESTAMOS_PERSONALES_PANEL_KEY = 'prestamos-personales'

/** Curated personal-loan offers, lowest TNA first. */
export function PrestamosPersonalesPanel() {
  const query = usePrestamosPersonales()
  const rows = useMemo(
    () => toPrestamoPersonalRows(query.data ?? []),
    [query.data],
  )

  const columns = useMemo<ColumnDef<PrestamoPersonalRow>[]>(
    () => [
      { accessorKey: 'entidad', header: 'Entidad' },
      { accessorKey: 'producto', header: 'Producto' },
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
        accessorKey: 'cftTeaPercent',
        header: 'CFT TEA %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'plazoMaxMeses',
        header: 'Plazo máx.',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : `${formatNumber(v, { maximumFractionDigits: 0 })} m`
        },
      },
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Préstamos personales"
      panelKey={PRESTAMOS_PERSONALES_PANEL_KEY}
      description="TNA, TEA y CFT de ofertas publicadas · menor TNA primero"
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar los préstamos personales' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.prestamosPersonales}
    >
      <div className="max-h-[22rem] overflow-y-auto">
        <DashboardTable
          data={rows}
          columns={columns}
          initialSorting={[{ id: 'tnaPercent', desc: false }]}
        />
      </div>
    </DashboardPanel>
  )
}
