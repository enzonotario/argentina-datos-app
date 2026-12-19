import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { ComisionDetalleCell } from '@/features/economia/components/ComisionDetalleCell'
import { PanelNativeSelect } from '@/features/economia/components/PanelNativeSelect'
import { useBrokerComisiones } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import {
  FINANZAS_ENDPOINTS,
  humanizeFinanzasSlug,
  BROKER_PLAN_LABELS,
  BROKER_PRODUCTO_LABELS,
  toBrokerComisionRows,
} from '@/services/finanzas'
import type { BrokerComisionRow } from '@/types/finanzas'

export const BROKERS_COMISIONES_PANEL_KEY = 'brokers-comisiones'

const PLAN_NONE = '__none__'

function cheapestPerEntity(rows: BrokerComisionRow[]): BrokerComisionRow[] {
  const best = new Map<string, BrokerComisionRow>()
  for (const row of rows) {
    if (row.tasaPercent == null) continue
    const prev = best.get(row.entidad)
    if (!prev || (prev.tasaPercent ?? Infinity) > row.tasaPercent) {
      best.set(row.entidad, row)
    }
  }
  return [...best.values()].sort(
    (a, b) =>
      (a.tasaPercent ?? Infinity) - (b.tasaPercent ?? Infinity) ||
      a.entidad.localeCompare(b.entidad, 'es'),
  )
}

/** Broker trading commissions grouped by product. */
export function BrokersComisionesPanel() {
  const query = useBrokerComisiones()
  const allRows = useMemo(
    () => toBrokerComisionRows(query.data?.comisiones ?? []),
    [query.data],
  )
  const [producto, setProducto] = useState('todos')
  const [moneda, setMoneda] = useState('todos')
  const [plan, setPlan] = useState('todos')

  const monedaRows = useMemo(
    () => (moneda === 'todos' ? allRows : allRows.filter((row) => row.moneda === moneda)),
    [allRows, moneda],
  )

  const productos = useMemo(() => {
    const counts = new Map<string, number>()
    for (const row of monedaRows) {
      if (row.producto === '—') continue
      counts.set(row.producto, (counts.get(row.producto) ?? 0) + 1)
    }
    const items = [...counts.entries()]
      .sort((a, b) =>
        humanizeFinanzasSlug(a[0], BROKER_PRODUCTO_LABELS).localeCompare(
          humanizeFinanzasSlug(b[0], BROKER_PRODUCTO_LABELS),
          'es',
        ),
      )
      .map(([id, count]) => ({
        id,
        label: `${humanizeFinanzasSlug(id, BROKER_PRODUCTO_LABELS)} (${count})`,
      }))
    return [{ id: 'todos', label: `Todos (${monedaRows.length})` }, ...items]
  }, [monedaRows])

  const monedas = useMemo(() => {
    const set = new Set(
      allRows.map((row) => row.moneda).filter((value): value is string => Boolean(value)),
    )
    return ['todos', ...[...set].sort((a, b) => a.localeCompare(b, 'es'))]
  }, [allRows])

  const selectedProducto =
    producto === 'todos' || productos.some((tab) => tab.id === producto)
      ? producto
      : 'todos'

  const planes = useMemo(() => {
    const source =
      selectedProducto === 'todos'
        ? monedaRows
        : monedaRows.filter((row) => row.producto === selectedProducto)
    const set = new Set(source.map((row) => row.plan))
    const named = [...set]
      .filter((value): value is string => Boolean(value))
      .sort((a, b) =>
        humanizeFinanzasSlug(a, BROKER_PLAN_LABELS).localeCompare(
          humanizeFinanzasSlug(b, BROKER_PLAN_LABELS),
          'es',
        ),
      )
    const options = [
      { id: 'todos', label: 'Todos' },
      ...named.map((id) => ({
        id,
        label: humanizeFinanzasSlug(id, BROKER_PLAN_LABELS),
      })),
    ]
    if (set.has(null)) options.push({ id: PLAN_NONE, label: 'Sin plan' })
    return options
  }, [monedaRows, selectedProducto])

  const selectedPlan = planes.some((option) => option.id === plan) ? plan : 'todos'

  const rows = useMemo(() => {
    return monedaRows
      .filter((row) => {
        if (selectedProducto !== 'todos' && row.producto !== selectedProducto) {
          return false
        }
        if (selectedPlan === PLAN_NONE) return row.plan == null
        if (selectedPlan !== 'todos' && row.plan !== selectedPlan) return false
        return true
      })
      .sort(
        (a, b) =>
          (a.tasaPercent ?? Infinity) - (b.tasaPercent ?? Infinity) ||
          a.entidad.localeCompare(b.entidad, 'es'),
      )
  }, [monedaRows, selectedPlan, selectedProducto])

  const barItems = useMemo(() => {
    if (selectedProducto === 'todos') return []
    const best = cheapestPerEntity(rows)
    const lowest = best[0]?.tasaPercent
    return best.map((row) => ({
      label: row.entidad,
      value: row.tasaPercent as number,
      highlight: row.tasaPercent === lowest,
    }))
  }, [rows, selectedProducto])

  const columns = useMemo<ColumnDef<BrokerComisionRow>[]>(() => {
    const cols: ColumnDef<BrokerComisionRow>[] = [
      { accessorKey: 'entidad', header: 'Entidad' },
    ]
    if (selectedProducto === 'todos') {
      cols.push({ accessorKey: 'productoLabel', header: 'Producto' })
    }
    cols.push(
      {
        accessorKey: 'planLabel',
        header: 'Plan',
      },
      {
        accessorKey: 'moneda',
        header: 'Moneda',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        accessorKey: 'operacionLabel',
        header: 'Operación',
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
      {
        accessorKey: 'detalle',
        header: 'Detalle',
        cell: ({ getValue }) => <ComisionDetalleCell text={getValue<string>()} />,
      },
    )
    return cols
  }, [selectedProducto])

  return (
    <DashboardPanel
      title="Comisiones de brokers"
      panelKey={BROKERS_COMISIONES_PANEL_KEY}
      description="Menor tasa primero · comparar entidades dentro de cada producto"
      tabs={productos}
      activeTab={selectedProducto}
      onTabChange={setProducto}
      actions={
        <div className="flex items-center gap-2">
          <PanelNativeSelect
            id="brokers-moneda"
            label="Moneda"
            value={moneda}
            onChange={setMoneda}
            options={monedas.map((id) => ({
              id,
              label: id === 'todos' ? 'Todas' : id,
            }))}
          />
          {planes.length > 2 ? (
            <PanelNativeSelect
              id="brokers-plan"
              label="Plan"
              value={selectedPlan}
              onChange={setPlan}
              options={planes}
            />
          ) : null}
        </div>
      }
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar las comisiones de brokers' : null}
      empty={!query.isLoading && !query.isError && allRows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.brokersComisiones}
      updatedAt={query.data?.fechaActualizacion}
      updatedAtPattern="dd/MM HH:mm"
    >
      {rows.length > 0 ? (
        <div className="space-y-3">
          {barItems.length > 0 ? (
            <HorizontalBarChart items={barItems} unit="%" labelWidth={120} />
          ) : null}
          <div className="max-h-[22rem] overflow-y-auto">
            <DashboardTable
              data={rows}
              columns={columns}
              initialSorting={[{ id: 'tasaPercent', desc: false }]}
            />
          </div>
        </div>
      ) : (
        <p className="text-muted-foreground px-2 py-3 text-xs">
          No hay comisiones para este filtro.
        </p>
      )}
    </DashboardPanel>
  )
}
