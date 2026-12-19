import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useFciFondos } from '@/hooks/economia'
import { formatCompact, formatNumber } from '@/lib/format'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { FINANZAS_ENDPOINTS, toFciFondoRows } from '@/services/finanzas'
import type { FciFondoRow } from '@/types/finanzas'

export const FCI_FONDOS_PANEL_KEY = 'fci-fondos'

const TOP_N = 40

/** Full fund universe, top names by assets. */
export function FciFondosPanel() {
  const query = useFciFondos()
  const [q, setQ] = useState('')
  const allRows = useMemo(
    () => toFciFondoRows(query.data?.fondos ?? []),
    [query.data],
  )
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const filtered = needle
      ? allRows.filter(
          (r) =>
            r.nombre.toLowerCase().includes(needle) ||
            (r.administradora ?? '').toLowerCase().includes(needle) ||
            (r.tipoRenta ?? '').toLowerCase().includes(needle),
        )
      : allRows
    return filtered.slice(0, TOP_N)
  }, [allRows, q])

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
        accessorKey: 'patrimonio',
        header: 'Patrimonio',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatCompact(v)
        },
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
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Fondos comunes de inversión"
      panelKey={FCI_FONDOS_PANEL_KEY}
      description={`Top ${TOP_N} por patrimonio · buscá por nombre, tipo o administradora`}
      actions={
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar"
          aria-label="Buscar fondo"
          className="border-border bg-background h-6 w-36 rounded-sm border px-1.5 font-mono text-[11px]"
          {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
        />
      }
      loading={query.isLoading}
      error={query.isError ? 'No se pudo cargar el listado de fondos' : null}
      empty={!query.isLoading && !query.isError && allRows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.fciFondos}
      updatedAt={query.data?.fechaActualizacion}
      updatedAtPattern="dd/MM HH:mm"
    >
      <div className="max-h-[22rem] overflow-y-auto">
        <DashboardTable
          data={rows}
          columns={columns}
          initialSorting={[{ id: 'patrimonio', desc: true }]}
        />
      </div>
    </DashboardPanel>
  )
}
