import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useFciComparatasas } from '@/hooks/economia'
import { formatCompact, formatNumber } from '@/lib/format'
import { AHORRO_ENDPOINTS } from '@/services/ahorro'
import { toFciFondoRows } from '@/services/finanzas'
import type { FciFondoRow } from '@/types/finanzas'

export const FCI_COMPARATASAS_PANEL_KEY = 'fci-comparatasas'

/** Curated fund comparison list. */
export function FciComparatasasPanel() {
  const query = useFciComparatasas()
  const rows = useMemo(
    () => toFciFondoRows(query.data?.fondos ?? []),
    [query.data],
  )

  const columns = useMemo<ColumnDef<FciFondoRow>[]>(
    () => [
      {
        accessorKey: 'nombre',
        header: 'Fondo',
        cell: ({ getValue }) => (
          <span className="block max-w-[16rem] truncate" title={getValue<string>()}>
            {getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: 'tipoRenta',
        header: 'Tipo',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        accessorKey: 'moneda',
        header: 'Moneda',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        accessorKey: 'tnaEstimada',
        header: 'TNA est. %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'unMes',
        header: '1M %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'patrimonio',
        header: 'Patrimonio',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatCompact(v)
        },
      },
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Comparación de tasas FCI"
      panelKey={FCI_COMPARATASAS_PANEL_KEY}
      description="Fondos curados · TNA estimada y rendimiento a 1 mes"
      loading={query.isLoading}
      error={query.isError ? 'No se pudo cargar la comparación de FCI' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={AHORRO_ENDPOINTS.fciComparatasas}
      updatedAt={query.data?.fechaActualizacion}
      updatedAtPattern="dd/MM HH:mm"
    >
      <div className="max-h-[22rem] overflow-y-auto">
        <DashboardTable
          data={rows}
          columns={columns}
          initialSorting={[{ id: 'tnaEstimada', desc: true }]}
        />
      </div>
    </DashboardPanel>
  )
}
