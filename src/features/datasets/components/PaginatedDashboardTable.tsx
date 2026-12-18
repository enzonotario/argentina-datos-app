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
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatDate, formatNumber } from '@/lib/format'
import type { DatasetRow } from '@/features/datasets/catalog'

interface PaginatedDashboardTableProps {
  rows: DatasetRow[]
  pageSize?: number
}

function inferColumns(rows: DatasetRow[]): ColumnDef<DatasetRow, unknown>[] {
  if (rows.length === 0) return []
  const keys = Object.keys(rows[0]!)
  return keys.map((key) => {
    const sample = rows.find((r) => r[key] != null)?.[key]
    const numeric = typeof sample === 'number'
    const looksLikeDate = key === 'fecha' || key.toLowerCase().includes('fecha')
    return {
      accessorKey: key,
      header: key,
      meta: {
        align: numeric ? ('right' as const) : ('left' as const),
        numeric,
      },
      cell: ({ getValue }) => {
        const v = getValue()
        if (v == null || v === '') return '—'
        if (looksLikeDate && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) {
          return formatDate(v)
        }
        if (typeof v === 'number') return formatNumber(v)
        return String(v)
      },
    } satisfies ColumnDef<DatasetRow, unknown>
  })
}

export function PaginatedDashboardTable({ rows, pageSize = 50 }: PaginatedDashboardTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'fecha', desc: true }])
  const columns = useMemo(() => inferColumns(rows), [rows])

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  })

  if (rows.length === 0) {
    return <p className="text-muted-foreground px-2 py-3 text-xs">Sin filas</p>
  }

  const pageIndex = table.getState().pagination.pageIndex
  const pageCount = table.getPageCount()

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b">
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  const sorted = header.column.getIsSorted()
                  return (
                    <th
                      key={header.id}
                      className={cn(
                        'text-muted-foreground px-2 py-1.5 font-mono text-[10px] font-medium tracking-wider uppercase',
                        header.column.columnDef.meta?.align === 'right' && 'text-right',
                      )}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 hover:text-foreground"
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
              <tr key={row.id} className="hover:bg-muted/40 border-b border-border/60">
                {row.getVisibleCells().map((cell) => {
                  const meta = cell.column.columnDef.meta
                  return (
                    <td
                      key={cell.id}
                      className={cn(
                        'px-2 py-1',
                        meta?.numeric && 'font-mono tabular-nums',
                        meta?.align === 'right' && 'text-right',
                      )}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 px-2 font-mono text-[10px]">
        <span>
          {rows.length} filas · página {pageIndex + 1}/{Math.max(pageCount, 1)}
        </span>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            className="font-mono text-[10px] uppercase"
          >
            Anterior
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            className="font-mono text-[10px] uppercase"
          >
            Siguiente
          </Button>
        </div>
      </div>
    </div>
  )
}
