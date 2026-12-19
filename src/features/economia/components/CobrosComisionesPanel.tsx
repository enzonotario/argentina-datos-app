import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { ComisionDetalleCell } from '@/features/economia/components/ComisionDetalleCell'
import { PanelNativeSelect } from '@/features/economia/components/PanelNativeSelect'
import { useCobrosComisiones } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import {
  COBRO_CANAL_LABELS,
  COBRO_MEDIO_LABELS,
  FINANZAS_ENDPOINTS,
  humanizeFinanzasSlug,
  toCobroComisionRows,
} from '@/services/finanzas'
import type { CobroComisionRow } from '@/types/finanzas'

export const COBROS_COMISIONES_PANEL_KEY = 'cobros-comisiones'

function cheapestPerEntity(rows: CobroComisionRow[]): CobroComisionRow[] {
  const best = new Map<string, CobroComisionRow>()
  for (const row of rows) {
    if (row.arancelPercent == null) continue
    const prev = best.get(row.entidad)
    if (!prev || (prev.arancelPercent ?? Infinity) > row.arancelPercent) {
      best.set(row.entidad, row)
    }
  }
  return [...best.values()].sort(
    (a, b) =>
      (a.arancelPercent ?? Infinity) - (b.arancelPercent ?? Infinity) ||
      a.entidad.localeCompare(b.entidad, 'es'),
  )
}

/** Payment-processor fees grouped by collection channel. */
export function CobrosComisionesPanel() {
  const query = useCobrosComisiones()
  const allRows = useMemo(
    () => toCobroComisionRows(query.data?.comisiones ?? []),
    [query.data],
  )
  const [canal, setCanal] = useState('todos')
  const [medio, setMedio] = useState('todos')

  const canales = useMemo(() => {
    const counts = new Map<string, number>()
    for (const row of allRows) {
      if (!row.canal) continue
      counts.set(row.canal, (counts.get(row.canal) ?? 0) + 1)
    }
    const order = ['qr', 'pos', 'link', 'checkout']
    const items = [...counts.keys()]
      .sort((a, b) => {
        const ia = order.indexOf(a)
        const ib = order.indexOf(b)
        if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
        return a.localeCompare(b, 'es')
      })
      .map((id) => ({
        id,
        label: `${humanizeFinanzasSlug(id, COBRO_CANAL_LABELS)} (${counts.get(id) ?? 0})`,
      }))
    return [{ id: 'todos', label: `Todos (${allRows.length})` }, ...items]
  }, [allRows])

  const selectedCanal =
    canal === 'todos' || canales.some((tab) => tab.id === canal) ? canal : 'todos'

  const canalRows = useMemo(
    () =>
      selectedCanal === 'todos'
        ? allRows
        : allRows.filter((row) => row.canal === selectedCanal),
    [allRows, selectedCanal],
  )

  const medios = useMemo(() => {
    const set = new Set(
      canalRows
        .map((row) => row.medioPago)
        .filter((value): value is string => Boolean(value)),
    )
    return [
      { id: 'todos', label: 'Todos' },
      ...[...set]
        .sort((a, b) =>
          humanizeFinanzasSlug(a, COBRO_MEDIO_LABELS).localeCompare(
            humanizeFinanzasSlug(b, COBRO_MEDIO_LABELS),
            'es',
          ),
        )
        .map((id) => ({
          id,
          label: humanizeFinanzasSlug(id, COBRO_MEDIO_LABELS),
        })),
    ]
  }, [canalRows])

  const selectedMedio = medios.some((option) => option.id === medio) ? medio : 'todos'

  const rows = useMemo(() => {
    const filtered =
      selectedMedio === 'todos'
        ? canalRows
        : canalRows.filter((row) => row.medioPago === selectedMedio)
    return [...filtered].sort(
      (a, b) =>
        (a.arancelPercent ?? Infinity) - (b.arancelPercent ?? Infinity) ||
        a.entidad.localeCompare(b.entidad, 'es'),
    )
  }, [canalRows, selectedMedio])

  const barItems = useMemo(() => {
    if (selectedCanal === 'todos') return []
    const best = cheapestPerEntity(rows)
    const lowest = best[0]?.arancelPercent
    return best.map((row) => ({
      label: row.entidad,
      value: row.arancelPercent as number,
      highlight: row.arancelPercent === lowest,
    }))
  }, [rows, selectedCanal])

  const columns = useMemo<ColumnDef<CobroComisionRow>[]>(() => {
    const cols: ColumnDef<CobroComisionRow>[] = [
      { accessorKey: 'entidad', header: 'Entidad' },
    ]
    if (selectedCanal === 'todos') {
      cols.push({ accessorKey: 'canalLabel', header: 'Canal' })
    }
    cols.push(
      { accessorKey: 'medioLabel', header: 'Medio' },
      { accessorKey: 'producto', header: 'Producto' },
      {
        accessorKey: 'arancelPercent',
        header: 'Arancel %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'acreditacion',
        header: 'Acreditación',
        cell: ({ getValue }) => (
          <span className="text-muted-foreground block max-w-[14rem] truncate">
            {getValue<string | null>() ?? '—'}
          </span>
        ),
      },
      {
        accessorKey: 'detalle',
        header: 'Condiciones',
        cell: ({ getValue }) => <ComisionDetalleCell text={getValue<string>()} />,
      },
    )
    return cols
  }, [selectedCanal])

  return (
    <DashboardPanel
      title="Comisiones de cobro"
      panelKey={COBROS_COMISIONES_PANEL_KEY}
      description="Menor arancel primero · comparar entidades dentro de cada canal"
      tabs={canales}
      activeTab={selectedCanal}
      onTabChange={(id) => {
        setCanal(id)
        setMedio('todos')
      }}
      actions={
        medios.length > 2 ? (
          <PanelNativeSelect
            id="cobros-medio"
            label="Medio"
            value={selectedMedio}
            onChange={setMedio}
            options={medios}
          />
        ) : null
      }
      loading={query.isLoading}
      error={query.isError ? 'No se pudieron cargar las comisiones de cobro' : null}
      empty={!query.isLoading && !query.isError && allRows.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={FINANZAS_ENDPOINTS.cobrosComisiones}
      updatedAt={query.data?.fechaActualizacion}
      updatedAtPattern="dd/MM HH:mm"
    >
      {rows.length > 0 ? (
        <div className="space-y-3">
          {barItems.length > 0 ? (
            <HorizontalBarChart items={barItems} unit="%" labelWidth={120} />
          ) : null}
          <div className="max-h-[22rem] overflow-y-auto">
            <DashboardTable
              data={rows}
              columns={columns}
              initialSorting={[{ id: 'arancelPercent', desc: false }]}
            />
          </div>
        </div>
      ) : (
        <p className="text-muted-foreground px-2 py-3 text-xs">
          No hay comisiones para este filtro.
        </p>
      )}
    </DashboardPanel>
  )
}
