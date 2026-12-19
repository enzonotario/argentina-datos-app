import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useFal } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import { FINANZAS_ENDPOINTS, toFalRows } from '@/services/finanzas'
import type { FalRow } from '@/types/finanzas'

export const FAL_PANEL_KEY = 'fal'

/** Labor-assistance fund alternatives and annual fees. */
export function FalPanel() {
  const query = useFal()
  const rows = useMemo(
    () => toFalRows(query.data?.alternativas ?? []),
    [query.data],
  )

  const columns = useMemo<ColumnDef<FalRow>[]>(
    () => [
      { accessorKey: 'entidad', header: 'Entidad' },
      { accessorKey: 'plan', header: 'Plan' },
      {
        accessorKey: 'horizonte',
        header: 'Horizonte',
        cell: ({ getValue }) =>
          (getValue<string | null>() ?? '—').replaceAll('_', ' '),
      },
      {
        accessorKey: 'comisionPercent',
        header: 'Comisión anual %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'moneda',
        header: 'Moneda',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Fondo de asistencia laboral"
      panelKey={FAL_PANEL_KEY}
      description="Alternativas publicadas y comisión anual"
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar las alternativas FAL' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.fal}
      updatedAt={query.data?.fechaActualizacion}
      updatedAtPattern="dd/MM HH:mm"
    >
      <DashboardTable
        data={rows}
        columns={columns}
        initialSorting={[{ id: 'comisionPercent', desc: false }]}
      />
    </DashboardPanel>
  )
}
