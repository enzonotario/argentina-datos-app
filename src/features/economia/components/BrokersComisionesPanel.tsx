import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { PanelNativeSelect } from '@/features/economia/components/PanelNativeSelect'
import { useBrokerComisiones } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import {
  FINANZAS_ENDPOINTS,
  toBrokerComisionRows,
} from '@/services/finanzas'
import type { BrokerComisionRow } from '@/types/finanzas'

export const BROKERS_COMISIONES_PANEL_KEY = 'brokers-comisiones'

/** Broker trading commissions, optionally filtered by product. */
export function BrokersComisionesPanel() {
  const query = useBrokerComisiones()
  const allRows = useMemo(
    () => toBrokerComisionRows(query.data?.comisiones ?? []),
    [query.data],
  )
  const productos = useMemo(() => {
    const set = new Set(allRows.map((r) => r.producto).filter((p) => p !== '—'))
    return ['todos', ...[...set].sort((a, b) => a.localeCompare(b, 'es'))]
  }, [allRows])
  const [producto, setProducto] = useState('todos')
  const rows = useMemo(
    () =>
      producto === 'todos'
        ? allRows
        : allRows.filter((r) => r.producto === producto),
    [allRows, producto],
  )

  const columns = useMemo<ColumnDef<BrokerComisionRow>[]>(
    () => [
      { accessorKey: 'entidad', header: 'Entidad' },
      { accessorKey: 'producto', header: 'Producto' },
      {
        accessorKey: 'plan',
        header: 'Plan',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        accessorKey: 'moneda',
        header: 'Moneda',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        accessorKey: 'tasaPercent',
        header: 'Tasa %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'derechoMercadoPercent',
        header: 'Der. mercado %',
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
      title="Comisiones de brokers"
      panelKey={BROKERS_COMISIONES_PANEL_KEY}
      description="Tasa publicada por producto, plan y moneda"
      actions={
        <PanelNativeSelect
          id="brokers-producto"
          label="Producto"
          value={producto}
          onChange={setProducto}
          options={productos.map((id) => ({
            id,
            label: id === 'todos' ? 'Todos' : id.replaceAll('_', ' '),
          }))}
        />
      }
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar las comisiones de brokers' : null}
      empty={!query.isLoading && !query.isError && allRows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.brokersComisiones}
      updatedAt={query.data?.fechaActualizacion}
      updatedAtPattern="dd/MM HH:mm"
    >
      <div className="max-h-[22rem] overflow-y-auto">
        <DashboardTable
          data={rows}
          columns={columns}
          initialSorting={[{ id: 'tasaPercent', desc: false }]}
        />
      </div>
    </DashboardPanel>
  )
}
