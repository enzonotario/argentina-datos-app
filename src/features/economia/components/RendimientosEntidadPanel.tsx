import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { PanelNativeSelect } from '@/features/economia/components/PanelNativeSelect'
import { useRendimientos } from '@/hooks/economia'
import { formatDate, formatNumber } from '@/lib/format'
import { FINANZAS_ENDPOINTS, toRendimientoEntidadRows } from '@/services/finanzas'
import type { RendimientoEntidadRow } from '@/types/finanzas'

export const RENDIMIENTOS_ENTIDAD_PANEL_KEY = 'rendimientos-por-entidad'

/** APY by asset for one yield provider (`/rendimientos/{entidad}`). */
export function RendimientosEntidadPanel() {
  const query = useRendimientos()
  const entidades = useMemo(
    () => (query.data ?? []).map((e) => e.entidad).sort((a, b) => a.localeCompare(b)),
    [query.data],
  )
  const [entidad, setEntidad] = useState<string | null>(null)
  const selected =
    entidad && entidades.includes(entidad) ? entidad : (entidades[0] ?? null)
  const entity = (query.data ?? []).find((e) => e.entidad === selected)
  const rows = useMemo(() => toRendimientoEntidadRows(entity), [entity])

  const columns = useMemo<ColumnDef<RendimientoEntidadRow>[]>(
    () => [
      { accessorKey: 'moneda', header: 'Moneda' },
      {
        accessorKey: 'apy',
        header: 'APY %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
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

  return (
    <DashboardPanel
      title="Rendimientos por entidad"
      panelKey={RENDIMIENTOS_ENTIDAD_PANEL_KEY}
      description="APY por activo de la entidad seleccionada"
      actions={
        selected ? (
          <PanelNativeSelect
            id="rendimientos-entidad"
            label="Entidad"
            value={selected}
            onChange={setEntidad}
            options={entidades.map((id) => ({ id, label: id }))}
          />
        ) : null
      }
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar los rendimientos' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={
        selected
          ? FINANZAS_ENDPOINTS.rendimientoEntidad(selected)
          : FINANZAS_ENDPOINTS.rendimientos
      }
      updatedAt={rows[0]?.fecha ?? undefined}
    >
      <DashboardTable
        data={rows}
        columns={columns}
        initialSorting={[{ id: 'apy', desc: true }]}
      />
    </DashboardPanel>
  )
}
