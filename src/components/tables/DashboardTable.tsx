import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { MetricChange } from '@/components/metrics/MetricChange'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { cn } from '@/lib/utils'

function renderHeaderLabel(node: ReactNode): ReactNode {
  return typeof node === 'string' ? <GlossaryText text={node} /> : node
}

interface DashboardTableProps<T> {
  data: T[]
  columns: ColumnDef<T, unknown>[]
  className?: string
  dense?: boolean
  /** Initial column sort; header arrow reflects this until the user re-sorts. */
  initialSorting?: SortingState
  onRowClick?: (row: T) => void
  isRowSelected?: (row: T) => boolean
}

export function DashboardTable<T>({
  data,
  columns,
  className,
  dense = true,
  initialSorting = [],
  onRowClick,
  isRowSelected,
}: DashboardTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting)

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  return (
    <div className={cn('overflow-x-auto', className)}>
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
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        ),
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
            <tr
              key={row.id}
              className={cn(
                'hover:bg-muted/40 border-b border-border/60',
                onRowClick && 'cursor-pointer',
                isRowSelected?.(row.original) && 'bg-muted/70',
              )}
              onClick={
                onRowClick ? () => onRowClick(row.original) : undefined
              }
            >
              {row.getVisibleCells().map((cell) => {
                const meta = cell.column.columnDef.meta
                return (
                  <td
                    key={cell.id}
                    className={cn(
                      dense ? 'px-2 py-1' : 'px-2 py-1.5',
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
  )
}

/** Helper cell for signed change coloring */
export function ChangeCell({
  value,
  asPercent = true,
  asRatio = false,
}: {
  value: number
  asPercent?: boolean
  asRatio?: boolean
}) {
  return <MetricChange value={value} asPercent={asPercent} asRatio={asRatio} />
}
