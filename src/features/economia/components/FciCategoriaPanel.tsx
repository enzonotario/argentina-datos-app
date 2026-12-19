import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useFciCategoria } from '@/hooks/economia'
import { formatCompact, formatDate, formatNumber } from '@/lib/format'
import { rateToPercent } from '@/services/ahorro'
import {
  FCI_CATEGORIA_LABELS,
  FINANZAS_ENDPOINTS,
  topFciCategoriaFondos,
} from '@/services/finanzas'
import {
  FCI_CATEGORIAS,
  type FciCategoria,
  type FciCategoriaFondo,
} from '@/types/finanzas'

export const FCI_CATEGORIA_PANEL_KEY = 'fci-categoria'

const CATEGORIA_TABS = FCI_CATEGORIAS.map((id) => ({
  id,
  label: FCI_CATEGORIA_LABELS[id],
}))

/** Latest fund prints for one FCI category (`/fci/{categoria}/ultimo`). */
export function FciCategoriaPanel() {
  const [categoria, setCategoria] = useState<FciCategoria>('mercadoDinero')
  const query = useFciCategoria(categoria)
  const rows = useMemo(
    () => topFciCategoriaFondos(query.data ?? []),
    [query.data],
  )
  const isOtros = categoria === 'otros'

  const fundColumns = useMemo<ColumnDef<FciCategoriaFondo>[]>(
    () => [
      {
        accessorKey: 'fondo',
        header: 'Fondo',
        cell: ({ getValue }) => (
          <span className="block max-w-[16rem] truncate" title={getValue<string>()}>
            {getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: 'horizonte',
        header: 'Horizonte',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        accessorKey: 'vcp',
        header: 'VCP',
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
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => {
          const f = getValue<string | null>()
          return f ? formatDate(f) : '—'
        },
      },
    ],
    [],
  )

  const otrosColumns = useMemo<ColumnDef<FciCategoriaFondo>[]>(
    () => [
      { accessorKey: 'fondo', header: 'Fondo' },
      {
        accessorKey: 'tna',
        header: 'TNA %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = rateToPercent(getValue<number | null>())
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'tea',
        header: 'TEA %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = rateToPercent(getValue<number | null>())
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'tope',
        header: 'Tope',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          if (v == null || v === 0) return 'Sin tope'
          return formatCompact(v)
        },
      },
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => {
          const f = getValue<string | null>()
          return f ? formatDate(f) : '—'
        },
      },
    ],
    [],
  )

  const updatedAt = query.data?.[0]?.fecha

  return (
    <DashboardPanel
      title="FCI por categoría"
      panelKey={FCI_CATEGORIA_PANEL_KEY}
      description="Último día publicado · top 40 por patrimonio"
      tabs={CATEGORIA_TABS}
      activeTab={categoria}
      onTabChange={(id) => setCategoria(id as FciCategoria)}
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar los FCI' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.fciCategoria(categoria, 'ultimo')}
      updatedAt={updatedAt ?? undefined}
    >
      <div className="max-h-[22rem] overflow-y-auto">
        <DashboardTable
          data={rows}
          columns={isOtros ? otrosColumns : fundColumns}
          initialSorting={
            isOtros
              ? [{ id: 'tna', desc: true }]
              : [{ id: 'patrimonio', desc: true }]
          }
        />
      </div>
    </DashboardPanel>
  )
}
