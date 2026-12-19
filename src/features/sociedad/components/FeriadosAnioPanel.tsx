import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { FeriadosCalendar } from '@/features/sociedad/components/FeriadosCalendar'
import { YearSelect } from '@/features/sociedad/components/YearSelect'
import { useFeriados } from '@/hooks/sociedad'
import { formatDate } from '@/lib/format'
import type { Feriado } from '@/types/feriados'

export const FERIADOS_ANIO_PANEL_KEY = 'feriados-anio'

function capitalize(value: string): string {
  if (!value) return value
  return value.charAt(0).toLocaleUpperCase('es-AR') + value.slice(1)
}

/** Year holiday calendar and list for `GET /feriados/{año}`. */
export function FeriadosAnioPanel() {
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const query = useFeriados(year)
  const items = useMemo(() => query.data?.items ?? [], [query.data])

  const upcoming = useMemo(() => {
    if (year !== currentYear) return []
    const now = new Date()
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    return items.filter((f) => f.fecha >= today).slice(0, 4)
  }, [items, year, currentYear])

  const columns = useMemo<ColumnDef<Feriado>[]>(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>(), "EEEE d 'de' MMMM"),
      },
      { accessorKey: 'nombre', header: 'Nombre' },
      {
        accessorKey: 'tipo',
        header: 'Tipo',
        cell: ({ getValue }) => capitalize(getValue<string>()),
      },
    ],
    [],
  )

  return (
    <DashboardPanel
      title="Feriados del año"
      panelKey={FERIADOS_ANIO_PANEL_KEY}
      description="Calendario y listado de feriados nacionales"
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar los feriados' : null}
      empty={!query.isLoading && !query.isError && items.length === 0}
      emptyMessage={`Sin feriados publicados para ${year}`}
      sourceName={query.data?.source.name}
      sourceUrl={query.data?.source.url}
      updatedAt={query.data?.updatedAt}
      actions={<YearSelect id="feriados-anio" year={year} onChange={setYear} min={2016} />}
    >
      {items.length > 0 ? (
        <div className="space-y-3">
          {upcoming.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {upcoming.map((f) => (
                <div
                  key={f.fecha}
                  className="border-border min-w-[11rem] rounded-sm border px-2 py-1.5"
                >
                  <div className="text-muted-foreground font-mono text-[10px]">
                    {formatDate(f.fecha, 'EEEE d MMM')}
                  </div>
                  <div className="text-xs font-medium">{f.nombre}</div>
                  <div className="text-muted-foreground font-mono text-[10px] capitalize">
                    {f.tipo}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
          <FeriadosCalendar year={year} feriados={items} />
          <DashboardTable
            data={items}
            columns={columns}
            initialSorting={[{ id: 'fecha', desc: false }]}
          />
        </div>
      ) : null}
    </DashboardPanel>
  )
}
