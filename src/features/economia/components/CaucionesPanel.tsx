import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useCauciones } from '@/hooks/economia'
import { formatCompact, formatDate, formatNumber } from '@/lib/format'
import { FINANZAS_ENDPOINTS } from '@/services/finanzas'
import type { Caucion, CaucionMoneda } from '@/types/finanzas'

export const CAUCIONES_PANEL_KEY = 'cauciones'

const MONEDA_TABS = [
  { id: 'ars', label: 'ARS' },
  { id: 'usd', label: 'USD' },
] as const

/** Live repo rates by tenor, ARS or USD. */
export function CaucionesPanel() {
  const [moneda, setMoneda] = useState<CaucionMoneda>('ars')
  const query = useCauciones(moneda)
  const rows = useMemo(
    () => [...(query.data ?? [])].sort((a, b) => a.plazo - b.plazo),
    [query.data],
  )
  const barItems = useMemo(
    () =>
      rows
        .filter((r) => r.tasaActual != null)
        .map((r) => ({
          label: `${r.plazo} d`,
          value: r.tasaActual as number,
        })),
    [rows],
  )

  const columns = useMemo<ColumnDef<Caucion>[]>(
    () => [
      {
        accessorKey: 'plazo',
        header: 'Plazo (d)',
        meta: { align: 'right', numeric: true },
      },
      {
        accessorKey: 'tasaActual',
        header: 'Tasa %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'tasaMinDia',
        header: 'Mín. día',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'tasaMaxDia',
        header: 'Máx. día',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'montoContado',
        header: 'Monto',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatCompact(v)
        },
      },
      {
        accessorKey: 'fechaVencimiento',
        header: 'Vence',
        cell: ({ getValue }) => {
          const v = getValue<string | null>()
          return v ? formatDate(v) : '—'
        },
      },
    ],
    [],
  )

  const updatedAt = rows[0]?.fechaActualizacion ?? undefined

  return (
    <DashboardPanel
      title="Cauciones"
      panelKey={CAUCIONES_PANEL_KEY}
      description="Tasa actual por plazo de liquidación"
      tabs={[...MONEDA_TABS]}
      activeTab={moneda}
      onTabChange={(id) => setMoneda(id as CaucionMoneda)}
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar las cauciones' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.cauciones(moneda)}
      updatedAt={updatedAt}
      updatedAtLabel="act."
      updatedAtPattern="dd/MM HH:mm"
    >
      {rows.length > 0 ? (
        <div className="space-y-3">
          <HorizontalBarChart items={barItems} unit="%" height={220} />
          <DashboardTable
            data={rows}
            columns={columns}
            initialSorting={[{ id: 'plazo', desc: false }]}
          />
        </div>
      ) : null}
    </DashboardPanel>
  )
}
