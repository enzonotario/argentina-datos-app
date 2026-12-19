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
import { useState, type ReactNode } from 'react'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

function renderHeaderLabel(node: ReactNode): ReactNode {
  return typeof node === 'string' ? <GlossaryText text={node} /> : node
}

interface HistorialTableProps<T> {
  data: T[]
  columns: ColumnDef<T, unknown>[]
  className?: string
  /** Initial column sort; header arrow reflects this until the user re-sorts. */
  initialSorting?: SortingState
  pageSize?: number
}

export function HistorialTable<T>({
  data,
  columns,
  className,
  initialSorting = [],
  pageSize = 50,
}: HistorialTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting)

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

  if (data.length === 0) {
    return <p className="text-muted-foreground px-2 py-3 text-xs">Sin filas</p>
  }

  const pageIndex = table.getState().pagination.pageIndex
  const pageCount = table.getPageCount()

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', className)}>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="bg-popover sticky top-0 z-10">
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
                          className="hover:text-foreground inline-flex items-center gap-1"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {renderHeaderLabel(
                            flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            ),
                          )}
                          {sorted === 'asc' ? (
                            <ArrowUp className="size-3" />
                          ) : sorted === 'desc' ? (
                            <ArrowDown className="size-3" />
                          ) : (
                            <ArrowUpDown className="size-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        renderHeaderLabel(
                          flexRender(header.column.columnDef.header, header.getContext()),
                        )
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="hover:bg-muted/40 border-border/60 border-b">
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

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 border-t px-2 py-1.5 font-mono text-[10px]">
        <span>
          {data.length} filas · página {pageIndex + 1}/{Math.max(pageCount, 1)}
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
