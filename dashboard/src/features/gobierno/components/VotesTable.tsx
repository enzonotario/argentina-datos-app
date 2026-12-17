import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { VoteResultBar } from '@/features/gobierno/components/VoteResultBar'
import { formatDate, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { ActaVotacion } from '@/types/gobierno'

interface VotesTableProps {
  data: ActaVotacion[]
  onSelect?: (acta: ActaVotacion) => void
  selectedId?: string | null
  dense?: boolean
  pageSize?: number
  /** Compact layout for dashboard panels (no horizontal scroll). */
  compact?: boolean
}

function resultadoTone(resultado: string): string {
  const r = resultado.toLowerCase()
  if (r.includes('afirm')) return 'border-emerald-600/40 text-emerald-700 dark:text-emerald-400'
  if (r.includes('negat')) return 'border-red-600/40 text-red-700 dark:text-red-400'
  return ''
}

/** Prefer the descriptive segment after an OD/expediente prefix. */
function displayTitulo(titulo: string): string {
  const m = titulo.match(/^O\.?D\.?\s*[\w./\s-]+[-–—]\s*(.+)$/i)
  if (m?.[1]?.trim()) return m[1].trim()
  return titulo
}

export function VotesTable({
  data,
  onSelect,
  selectedId,
  dense = true,
  pageSize = 40,
  compact = false,
}: VotesTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'fecha', desc: true }])

  const columns = useMemo<ColumnDef<ActaVotacion>[]>(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => (
          <span className="font-mono tabular-nums whitespace-nowrap">
            {formatDate(getValue<string>())}
          </span>
        ),
        size: 88,
      },
      ...(compact
        ? []
        : [
            {
              accessorKey: 'camara',
              header: 'Cámara',
              cell: ({ getValue }) => (
                <Badge variant="outline" className="font-mono text-[9px] uppercase">
                  {getValue<string>() === 'diputados' ? 'Dip.' : 'Sen.'}
                </Badge>
              ),
              size: 56,
            } satisfies ColumnDef<ActaVotacion>,
          ]),
      {
        accessorKey: 'titulo',
        header: 'Título',
        cell: ({ getValue }) => {
          const title = getValue<string>()
          return (
            <span className="block min-w-0 truncate" title={title}>
              {displayTitulo(title)}
            </span>
          )
        },
      },
      {
        accessorKey: 'resultado',
        header: 'Res.',
        cell: ({ getValue }) => {
          const value = getValue<string>()
          return (
            <Badge
              variant="outline"
              className={cn('font-mono text-[9px] whitespace-nowrap', resultadoTone(value))}
              title={value}
            >
              {value.length > 10 ? `${value.slice(0, 9)}…` : value}
            </Badge>
          )
        },
        size: 72,
      },
      {
        id: 'votos',
        header: 'Votos',
        enableSorting: false,
        cell: ({ row }) => (
          <VoteResultBar
            afirmativos={row.original.afirmativos}
            negativos={row.original.negativos}
            abstenciones={row.original.abstenciones}
            ausentes={row.original.ausentes}
            showLabels={!compact}
            className={compact ? 'min-w-[64px]' : undefined}
          />
        ),
        size: compact ? 72 : 120,
      },
    ],
    [compact],
  )

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  })

  const pageIndex = table.getState().pagination.pageIndex
  const pageCount = table.getPageCount()

  return (
    <div className="space-y-2">
      <div className={cn(compact ? 'overflow-hidden' : 'overflow-x-auto')}>
        <table className="w-full table-fixed border-collapse text-left text-xs">
          <colgroup>
            <col style={{ width: compact ? '22%' : '14%' }} />
            {!compact ? <col style={{ width: '10%' }} /> : null}
            <col />
            <col style={{ width: compact ? '18%' : '14%' }} />
            <col style={{ width: compact ? '20%' : '18%' }} />
          </colgroup>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b">
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  const sorted = header.column.getIsSorted()
                  return (
                    <th
                      key={header.id}
                      className="text-muted-foreground px-1.5 py-1.5 font-mono text-[10px] font-medium tracking-wider uppercase"
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          className="hover:text-foreground inline-flex items-center gap-1"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === 'asc' ? (
                            <ArrowUp className="size-3" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="size-3" />
                          ) : (
                            <ArrowUpDown className="size-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={cn(
                  'hover:bg-muted/40 border-border/60 border-b',
                  onSelect && 'cursor-pointer',
                  selectedId === row.original.id && 'bg-muted/60',
                )}
                onClick={onSelect ? () => onSelect(row.original) : undefined}
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={cn(
                      'min-w-0',
                      dense ? 'px-1.5 py-1' : 'px-2 py-1.5',
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pageCount > 1 ? (
        <div className="text-muted-foreground flex items-center justify-between gap-2 px-2 font-mono text-[10px]">
          <span>
            {formatNumber(data.length, { maximumFractionDigits: 0 })} actas · página{' '}
            {pageIndex + 1}/{pageCount}
          </span>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-6 px-2 font-mono text-[10px] uppercase"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-6 px-2 font-mono text-[10px] uppercase"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              Siguiente
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
