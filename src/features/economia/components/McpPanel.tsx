import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useMcp } from '@/hooks/economia'
import { formatDate } from '@/lib/format'
import { FINANZAS_ENDPOINTS } from '@/services/finanzas'
import type { McpProveedor } from '@/types/finanzas'

export const MCP_PANEL_KEY = 'mcp'

function yesNo(value: boolean | null | undefined): string {
  if (value == null) return '—'
  return value ? 'Sí' : 'No'
}

/** Providers that publish a model-context endpoint. */
export function McpPanel() {
  const query = useMcp()
  const rows = query.data ?? []

  const columns = useMemo<ColumnDef<McpProveedor>[]>(
    () => [
      {
        id: 'nombre',
        header: 'Entidad',
        accessorFn: (r) => r.nombre?.trim() || r.entidad,
      },
      {
        accessorKey: 'estado',
        header: 'Estado',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        accessorKey: 'mcp',
        header: 'MCP',
        cell: ({ getValue }) => yesNo(getValue<boolean | null>()),
      },
      {
        accessorKey: 'fechaFuente',
        header: 'Fecha fuente',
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
      title="Proveedores MCP"
      panelKey={MCP_PANEL_KEY}
      description="Entidades con endpoint de contexto publicado"
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar los proveedores MCP' : null}
      empty={!query.isLoading && !query.isError && rows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.mcp}
    >
      <DashboardTable data={rows} columns={columns} />
    </DashboardPanel>
  )
}
