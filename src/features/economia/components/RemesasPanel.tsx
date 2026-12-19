import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useRemesas } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import { FINANZAS_ENDPOINTS } from '@/services/finanzas'
import type { Remesa } from '@/types/finanzas'

export const REMESAS_PANEL_KEY = 'remesas'

function yesNo(value: boolean | null | undefined): string {
  if (value == null) return '—'
  return value ? 'Sí' : 'No'
}

/** Cross-border account and remittance providers. */
export function RemesasPanel() {
  const query = useRemesas()
  const rows = query.data?.remesas ?? []

  const columns = useMemo<ColumnDef<Remesa>[]>(
    () => [
      { accessorKey: 'compania', header: 'Compañía' },
      {
        accessorKey: 'moneda',
        header: 'Moneda',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        accessorKey: 'cuentaPropia',
        header: 'Cuenta propia',
        cell: ({ getValue }) => yesNo(getValue<boolean | null>()),
      },
      {
        accessorKey: 'tarjetaUsa',
        header: 'Tarjeta USD',
        cell: ({ getValue }) => yesNo(getValue<boolean | null>()),
      },
      {
        accessorKey: 'costoRecibirPagos',
        header: 'Costo recibir',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        accessorKey: 'retiroArs',
        header: 'Retiro ARS',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        id: 'rating',
        header: 'Rating iOS',
        accessorFn: (r) => r.calificacionIos ?? r.calificacionAndroid ?? null,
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
      title="Remesas y cuentas del exterior"
      panelKey={REMESAS_PANEL_KEY}
      description="Costos de cobro, retiro a pesos y medios de recepción"
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar las remesas' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.remesas}
      updatedAt={query.data?.fechaActualizacion}
      updatedAtPattern="dd/MM HH:mm"
    >
      <DashboardTable data={rows} columns={columns} />
    </DashboardPanel>
  )
}
