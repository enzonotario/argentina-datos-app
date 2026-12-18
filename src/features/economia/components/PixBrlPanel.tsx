import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { useComparaPixQuotes } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import {
  COMPARAPIX_ENDPOINTS,
  COMPARAPIX_SOURCE,
  bestPixBuy,
  flattenPixBrlArs,
} from '@/services/comparapix'
import type { ComparaPixRow } from '@/types/ahorro'
import { cn } from '@/lib/utils'

export function PixBrlPanel() {
  const quotesQ = useComparaPixQuotes()
  const rows = useMemo(() => flattenPixBrlArs(quotesQ.data ?? {}), [quotesQ.data])
  const best = useMemo(() => bestPixBuy(rows), [rows])

  const columns = useMemo<ColumnDef<ComparaPixRow>[]>(
    () => [
      {
        accessorKey: 'provider',
        header: 'Proveedor',
        cell: ({ row, getValue }) => {
          const name = getValue<string>()
          const isBest = best?.provider === row.original.provider
          return (
            <span className={cn(isBest && 'text-positive font-medium')}>
              {name}
              {row.original.stale ? (
                <span className="text-muted-foreground"> · stale</span>
              ) : null}
            </span>
          )
        },
      },
      {
        accessorKey: 'buy',
        header: 'Comprar BRL',
        meta: { align: 'right', numeric: true },
        cell: ({ row, getValue }) => {
          const v = getValue<number | null>()
          const isBest = best?.provider === row.original.provider
          return (
            <span
              className={cn(
                'font-mono tabular-nums',
                isBest && 'text-positive font-medium',
              )}
            >
              {v == null ? '—' : formatNumber(v)}
              {isBest ? ' ★' : ''}
            </span>
          )
        },
      },
      {
        accessorKey: 'sell',
        header: 'Vender BRL',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'spreadPct',
        header: 'Spread %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
    ],
    [best?.provider],
  )

  const updatedAt = rows
    .map((r) => r.updatedAt)
    .filter((x): x is string => Boolean(x))
    .sort()
    .at(-1)

  return (
    <DashboardPanel
      title="PIX / BRL"
      description="ComparaPix · ARS por BRL · ★ más barato para comprar"
      loading={quotesQ.isLoading}
      error={quotesQ.isError ? 'No se pudo cargar ComparaPix' : null}
      empty={!quotesQ.isLoading && !quotesQ.isError && rows.length === 0}
      sourceName={COMPARAPIX_SOURCE.agency}
      sourceUrl={COMPARAPIX_ENDPOINTS.quotes}
      updatedAt={updatedAt ?? undefined}
      updatedAtLabel="act."
      updatedAtPattern="dd/MM HH:mm"
    >
      <DashboardTable
        data={rows}
        columns={columns}
        initialSorting={[{ id: 'buy', desc: false }]}
      />
    </DashboardPanel>
  )
}
