import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Input } from '@/components/ui/input'
import { useRemCatalog } from '@/hooks/economia'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'

export const REM_INDICE_PANEL_KEY = 'rem-indice'

interface RemCatalogRow {
  n: number
  path: string
}

/** Catalog of REM report paths from `GET /finanzas/rem`. */
export function RemIndicePanel() {
  const query = useRemCatalog()
  const [filtro, setFiltro] = useState('')
  const paths = useMemo(() => query.data?.paths ?? [], [query.data])

  const rows = useMemo<RemCatalogRow[]>(() => {
    const q = filtro.trim().toLowerCase()
    const filtered = q ? paths.filter((p) => p.toLowerCase().includes(q)) : paths
    return filtered.map((path, i) => ({ n: i + 1, path }))
  }, [paths, filtro])

  const columns = useMemo<ColumnDef<RemCatalogRow>[]>(
    () => [
      {
        accessorKey: 'n',
        header: '#',
        meta: { align: 'right', numeric: true },
      },
      {
        accessorKey: 'path',
        header: 'Ruta',
        cell: ({ getValue }) => (
          <span className="font-mono text-[11px]">{getValue<string>()}</span>
        ),
      },
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Índice REM"
      panelKey={REM_INDICE_PANEL_KEY}
      description="Rutas de informes publicados"
      loading={query.isLoading}
      error={query.isError ? 'No se pudo cargar el índice REM' : null}
      empty={!query.isLoading && !query.isError && paths.length === 0}
      sourceName={query.data?.source.name}
      sourceUrl={query.data?.source.url}
      actions={
        <Input
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder="Filtrar, ej. 2025 o ultimo"
          className="h-6 w-44 text-xs"
          {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
        />
      }
    >
      {rows.length > 0 ? (
        <DashboardTable data={rows} columns={columns} />
      ) : filtro ? (
        <p className="text-muted-foreground p-2 text-xs">Sin coincidencias</p>
      ) : null}
    </DashboardPanel>
  )
}
