import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { Input } from '@/components/ui/input'
import {
  DATASETS,
  searchDatasets,
  type DatasetCategory,
  type DatasetDefinition,
} from '@/features/datasets/catalog'

const CATEGORY_TABS: { id: string; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'Economía', label: 'Economía' },
  { id: 'Mercados', label: 'Mercados' },
  { id: 'Gobierno', label: 'Gobierno' },
  { id: 'Sociedad', label: 'Sociedad' },
  { id: 'Territorio', label: 'Territorio' },
]

export function DatasetsPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')

  const rows = useMemo(() => {
    const searched = searchDatasets(query)
    if (category === 'all') return searched
    return searched.filter((d) => d.category === (category as DatasetCategory))
  }, [query, category])

  const columns = useMemo<ColumnDef<DatasetDefinition, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Nombre',
        cell: ({ row }) => (
          <Link
            to="/datos/$dataset"
            params={{ dataset: row.original.id }}
            className="text-foreground font-medium underline-offset-2 hover:underline"
          >
            {row.original.name}
          </Link>
        ),
      },
      {
        accessorKey: 'category',
        header: 'Categoría',
        cell: ({ getValue }) => (
          <span className="font-mono text-[10px] uppercase">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: 'agency',
        header: 'Fuente',
      },
      {
        accessorKey: 'frequency',
        header: 'Frecuencia',
      },
      {
        accessorKey: 'unit',
        header: 'Unidad',
      },
      {
        id: 'lastDataDate',
        header: 'Último dato',
        enableSorting: false,
        cell: () => <span className="text-muted-foreground">—</span>,
      },
    ],
    [],
  )

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-sm font-semibold tracking-tight">Datos</h1>
        <p className="text-muted-foreground text-xs">
          Catálogo de datasets consumidos por el dashboard ({DATASETS.length} series / tablas)
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedTabs
          tabs={CATEGORY_TABS}
          value={category}
          onChange={setCategory}
          aria-label="Categoría"
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar dataset, fuente, unidad…"
          className="h-7 max-w-xs font-mono text-xs"
          aria-label="Buscar datasets"
        />
      </div>

      <DashboardPanel
        title="Catálogo"
        description={`${rows.length} resultados`}
        contentClassName="p-0"
      >
        <DashboardTable
          data={rows}
          columns={columns}
          initialSorting={[{ id: 'name', desc: false }]}
        />
      </DashboardPanel>

      <p className="text-muted-foreground font-mono text-[10px]">
        La fecha del último dato se carga al abrir el detalle (sin disparar fetches en el listado).
      </p>
    </div>
  )
}
