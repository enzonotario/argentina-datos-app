import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { usePrestamosPersonalesBcra } from '@/hooks/economia'
import { formatCompact, formatNumber } from '@/lib/format'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import {
  FINANZAS_ENDPOINTS,
  toPrestamoPersonalBcraRows,
} from '@/services/finanzas'
import type { PrestamoPersonalBcraRow } from '@/types/finanzas'

export const PRESTAMOS_PERSONALES_BCRA_PANEL_KEY = 'prestamos-personales-bcra'

const TOP_N = 50

/** Central-bank personal-loan catalog, lowest published max TEA first. */
export function PrestamosPersonalesBcraPanel() {
  const query = usePrestamosPersonalesBcra()
  const [q, setQ] = useState('')
  const allRows = useMemo(
    () => toPrestamoPersonalBcraRows(query.data ?? []),
    [query.data],
  )
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const filtered = needle
      ? allRows.filter(
          (r) =>
            r.entidad.toLowerCase().includes(needle) ||
            r.producto.toLowerCase().includes(needle),
        )
      : allRows
    return filtered.slice(0, TOP_N)
  }, [allRows, q])

  const columns = useMemo<ColumnDef<PrestamoPersonalBcraRow>[]>(
    () => [
      {
        accessorKey: 'entidad',
        header: 'Entidad',
        cell: ({ getValue }) => (
          <span className="block max-w-[16rem] truncate" title={getValue<string>()}>
            {getValue<string>()}
          </span>
        ),
      },
      { accessorKey: 'producto', header: 'Producto' },
      {
        accessorKey: 'teaMax',
        header: 'TEA máx. %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'cftTeaMax',
        header: 'CFT máx. %',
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
      {
        accessorKey: 'montoMax',
        header: 'Monto máx.',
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
      title="Préstamos personales · catálogo"
      panelKey={PRESTAMOS_PERSONALES_BCRA_PANEL_KEY}
      description={`Top ${TOP_N} por TEA máxima publicada · filtrá por entidad o producto`}
      actions={
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar"
          aria-label="Buscar entidad o producto"
          className="border-border bg-background h-6 w-36 rounded-sm border px-1.5 font-mono text-[11px]"
          {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
        />
      }
      loading={query.isLoading}
      error={
        query.isError ? 'No se pudo cargar el catálogo de préstamos personales' : null
      }
      empty={!query.isLoading && !query.isError && allRows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.prestamosPersonalesBcra}
    >
      <div className="max-h-[22rem] overflow-y-auto">
        <DashboardTable
          data={rows}
          columns={columns}
          initialSorting={[{ id: 'teaMax', desc: false }]}
        />
      </div>
    </DashboardPanel>
  )
}
