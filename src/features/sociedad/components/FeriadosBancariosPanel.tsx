import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { YearSelect } from '@/features/sociedad/components/YearSelect'
import { useFeriadosBancarios } from '@/hooks/sociedad'
import { formatDate } from '@/lib/format'
import type { FeriadoBancario } from '@/types/feriados'

export const FERIADOS_BANCARIOS_PANEL_KEY = 'feriados-bancarios'

/** Bank holiday list for `GET /feriados-bancarios/{año}`. */
export function FeriadosBancariosPanel() {
  const [year, setYear] = useState(new Date().getFullYear())
  const query = useFeriadosBancarios(year)
  const items = query.data?.items ?? []

  const columns = useMemo<ColumnDef<FeriadoBancario>[]>(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>(), "EEEE d 'de' MMMM yyyy"),
      },
      { accessorKey: 'nombre', header: 'Nombre' },
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Feriados bancarios"
      panelKey={FERIADOS_BANCARIOS_PANEL_KEY}
      description={`Calendario bancario ${year} · ${items.length} días`}
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar los feriados bancarios' : null}
      empty={!query.isLoading && !query.isError && items.length === 0}
      emptyMessage={`Sin feriados bancarios para ${year}`}
      sourceName={query.data?.source.name}
      sourceUrl={query.data?.source.url}
      updatedAt={query.data?.updatedAt}
      actions={
        <YearSelect id="feriados-bancarios-anio" year={year} onChange={setYear} min={2011} />
      }
    >
      {items.length > 0 ? (
        <DashboardTable
          data={items}
          columns={columns}
          initialSorting={[{ id: 'fecha', desc: false }]}
        />
      ) : null}
    </DashboardPanel>
  )
}
