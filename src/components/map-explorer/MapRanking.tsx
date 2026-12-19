import { useMemo, useState, type ReactNode } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { HistorialDialog } from '@/components/panels/HistorialDialog'
import type { PanelSource } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export interface MapRankingRow {
  id: string
  label: string
  sublabel?: string
  value: number | null
}

export function MapRanking<T extends MapRankingRow>({
  rows,
  selectedId,
  onSelect,
  formatValue,
  topN = 8,
  searchable = false,
  searchPlaceholder = 'Buscar unidad',
  dialogTitle = 'Ranking completo',
  dialogColumns,
  csvFilename,
  csvRows,
  csvFromRows,
  sources,
  updatedAt,
  emptyLabel = 'Sin datos',
  className,
}: {
  rows: T[]
  selectedId?: string | null
  onSelect: (id: string) => void
  formatValue: (value: number | null) => string
  topN?: number
  searchable?: boolean
  searchPlaceholder?: string
  dialogTitle?: string
  dialogColumns?: ColumnDef<T, unknown>[]
  csvFilename?: string
  csvRows?: Array<Record<string, string | number | null | undefined>>
  csvFromRows?: (rows: T[]) => Array<Record<string, string | number | null | undefined>>
  sources?: PanelSource[]
  updatedAt?: string | Date
  emptyLabel?: string
  className?: string
}) {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('es')
    if (!q) return rows
    return rows.filter(
      (row) =>
        row.label.toLocaleLowerCase('es').includes(q) ||
        (row.sublabel?.toLocaleLowerCase('es').includes(q) ?? false) ||
        row.id.includes(q),
    )
  }, [rows, search])

  const finite = filtered
    .map((row) => row.value)
    .filter((value): value is number => value != null && Number.isFinite(value))
  const maxAbs =
    finite.length === 0 ? 1 : Math.max(...finite.map((value) => Math.abs(value)), 1e-9)

  const preview = filtered.slice(0, topN)

  const columns = useMemo<ColumnDef<T, unknown>[]>(() => {
    if (dialogColumns) return dialogColumns
    return [
      {
        id: 'rank',
        header: '#',
        cell: ({ row }) => row.index + 1,
        meta: { align: 'right', numeric: true },
      },
      {
        accessorKey: 'label',
        header: 'Unidad',
        cell: ({ row, getValue }) => (
          <button
            type="button"
            className="hover:text-foreground max-w-[16rem] text-left underline-offset-2 hover:underline"
            onClick={(event) => {
              event.stopPropagation()
              onSelect(row.original.id)
            }}
            title={
              row.original.sublabel
                ? `${getValue<string>()} · ${row.original.sublabel}`
                : getValue<string>()
            }
          >
            <span className="block truncate">{getValue<string>()}</span>
            {row.original.sublabel ? (
              <span className="text-muted-foreground block truncate font-mono text-[10px]">
                {row.original.sublabel}
              </span>
            ) : null}
          </button>
        ),
      },
      {
        accessorKey: 'value',
        header: 'Valor',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatValue(getValue<number | null>()),
      },
    ]
  }, [dialogColumns, formatValue, onSelect])

  const resolvedCsvRows =
    csvFromRows?.(filtered) ??
    csvRows ??
    filtered.map((row, index) => ({
      rank: index + 1,
      id: row.id,
      nombre: row.label,
      sublabel: row.sublabel,
      valor: row.value,
    }))

  return (
    <div className={cn('flex min-h-0 flex-col gap-2', className)}>
      {searchable ? (
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={searchPlaceholder}
          className="h-7 font-mono text-[11px]"
        />
      ) : null}

      {filtered.length === 0 ? (
        <p className="text-muted-foreground font-mono text-[11px]">{emptyLabel}</p>
      ) : (
        <ul className="min-h-0 space-y-1 overflow-auto">
          {preview.map((row) => {
            const width =
              row.value == null ? 0 : Math.max(4, (Math.abs(row.value) / maxAbs) * 100)
            const negative = (row.value ?? 0) < 0
            const selected = row.id === selectedId
            return (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => onSelect(row.id)}
                  className={cn(
                    'hover:bg-muted/40 flex w-full items-center gap-2 rounded-sm px-1 py-0.5 text-left',
                    selected && 'bg-muted/70',
                  )}
                  title={row.sublabel ? `${row.label} · ${row.sublabel}` : row.label}
                >
                  <span
                    className={cn(
                      'shrink-0',
                      row.sublabel ? 'w-[6.75rem]' : 'w-[4.75rem]',
                    )}
                  >
                    <span className="block truncate font-mono text-[10px]">
                      {row.label}
                    </span>
                    {row.sublabel ? (
                      <span className="text-muted-foreground block truncate font-mono text-[9px]">
                        {row.sublabel}
                      </span>
                    ) : null}
                  </span>
                  <span className="bg-muted relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-sm">
                    <span
                      className={
                        negative
                          ? 'bg-destructive absolute inset-y-0 left-0'
                          : 'bg-foreground/70 absolute inset-y-0 left-0'
                      }
                      style={{ width: `${width}%` }}
                    />
                  </span>
                  <span className="w-[5.5rem] shrink-0 text-right font-mono text-[10px] tabular-nums">
                    {formatValue(row.value)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {filtered.length > topN || searchable || csvFilename ? (
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground font-mono text-[10px]">
            {filtered.length} unidades
          </span>
          <HistorialDialog
            title={dialogTitle}
            triggerLabel="Ver todos"
            csvFilename={csvFilename}
            csvRows={resolvedCsvRows}
            sources={sources}
            updatedAt={updatedAt}
          >
            <div className="flex min-h-0 flex-1 flex-col gap-2 p-2">
              {searchable ? (
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-7 font-mono text-[11px]"
                />
              ) : null}
              <div className="min-h-0 flex-1 overflow-auto">
                <DashboardTable
                  data={filtered}
                  columns={columns}
                  initialSorting={[{ id: 'value', desc: true }]}
                  onRowClick={(row) => onSelect(row.id)}
                  isRowSelected={(row) => row.id === selectedId}
                />
              </div>
            </div>
          </HistorialDialog>
        </div>
      ) : null}
    </div>
  )
}

export function MapRankingFooter({ children }: { children: ReactNode }) {
  return <p className="text-muted-foreground font-mono text-[10px]">{children}</p>
}
