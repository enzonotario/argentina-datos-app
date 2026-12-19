import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useCobrosComisiones } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import { FINANZAS_ENDPOINTS, toCobroComisionRows } from '@/services/finanzas'
import type { CobroComisionRow } from '@/types/finanzas'

export const COBROS_COMISIONES_PANEL_KEY = 'cobros-comisiones'

/** Payment-processor fees by product and channel. */
export function CobrosComisionesPanel() {
  const query = useCobrosComisiones()
  const rows = useMemo(
    () => toCobroComisionRows(query.data?.comisiones ?? []),
    [query.data],
  )

  const columns = useMemo<ColumnDef<CobroComisionRow>[]>(
    () => [
      { accessorKey: 'entidad', header: 'Entidad' },
      { accessorKey: 'producto', header: 'Producto' },
      {
        accessorKey: 'canal',
        header: 'Canal',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        accessorKey: 'arancelPercent',
        header: 'Arancel %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'acreditacion',
        header: 'Acreditación',
        cell: ({ getValue }) => (
          <span className="text-muted-foreground block max-w-[14rem] truncate">
            {getValue<string | null>() ?? '—'}
          </span>
        ),
      },
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Comisiones de cobro"
      panelKey={COBROS_COMISIONES_PANEL_KEY}
      description="Arancel por producto y canal de cobro"
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar las comisiones de cobro' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.cobrosComisiones}
      updatedAt={query.data?.fechaActualizacion}
      updatedAtPattern="dd/MM HH:mm"
    >
      <div className="max-h-[22rem] overflow-y-auto">
        <DashboardTable
          data={rows}
          columns={columns}
          initialSorting={[{ id: 'arancelPercent', desc: false }]}
        />
      </div>
    </DashboardPanel>
  )
}
