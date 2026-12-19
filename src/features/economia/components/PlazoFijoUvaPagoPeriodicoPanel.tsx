import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { usePlazoFijoUvaPagoPeriodico } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import {
  AHORRO_ENDPOINTS,
  toPlazoFijoUvaPagoPeriodicoRows,
} from '@/services/ahorro'
import type { PlazoFijoUvaPagoPeriodicoRow } from '@/types/ahorro'

export const PLAZO_FIJO_UVA_PAGO_PERIODICO_PANEL_KEY =
  'plazo-fijo-uva-pago-periodico'

/** Bank offers for UVA time deposits with periodic interest payments. */
export function PlazoFijoUvaPagoPeriodicoPanel() {
  const query = usePlazoFijoUvaPagoPeriodico()
  const rows = useMemo(
    () => toPlazoFijoUvaPagoPeriodicoRows(query.data ?? []),
    [query.data],
  )

  const barItems = useMemo(
    () =>
      rows.map((r) => ({
        label: `${r.entidad} · ${r.plazoLabel}`,
        value: r.tnaPercent,
      })),
    [rows],
  )

  const columns = useMemo<ColumnDef<PlazoFijoUvaPagoPeriodicoRow>[]>(
    () => [
      { accessorKey: 'entidad', header: 'Entidad' },
      { accessorKey: 'plazoLabel', header: 'Plazo' },
      {
        accessorKey: 'tnaPercent',
        header: 'TNA %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'teaPercent',
        header: 'TEA %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      { accessorKey: 'nombre', header: 'Producto' },
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Plazo fijo UVA con pago periódico"
      panelKey={PLAZO_FIJO_UVA_PAGO_PERIODICO_PANEL_KEY}
      description="TNA y TEA por entidad y tramo de plazo"
      loading={query.isLoading}
      error={
        query.isError ? 'No se pudo cargar plazo fijo UVA de pago periódico' : null
      }
      empty={!query.isLoading && !query.isError && rows.length === 0}
      emptyMessage="No hay proveedores con tasas UVA de pago periódico"
      sourceName="ArgentinaDatos"
      sourceUrl={AHORRO_ENDPOINTS.plazoFijoUvaPagoPeriodico}
    >
      {rows.length > 0 ? (
        <div className="space-y-3">
          <HorizontalBarChart
            items={barItems}
            unit="%"
            height={Math.max(180, barItems.length * 22 + 40)}
            labelWidth={280}
          />
          <DashboardTable data={rows} columns={columns} />
        </div>
      ) : null}
    </DashboardPanel>
  )
}
