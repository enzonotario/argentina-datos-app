import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ChangeCell, DashboardTable } from '@/components/tables/DashboardTable'
import { useComparaDolarHistory, useComparaDolarProviders } from '@/hooks/economia'
import { formatArsPrice, formatNumber } from '@/lib/format'
import {
  COMPARADOLAR_ENDPOINTS,
  COMPARADOLAR_SOURCE,
  bestAsk,
  bestBid,
  providerLabel,
  spreadPct,
} from '@/services/comparadolar'
import type { ComparaDolarAsset, ComparaDolarProvider } from '@/types/ahorro'
import { cn } from '@/lib/utils'

const ASSET_TABS: { id: ComparaDolarAsset; label: string }[] = [
  { id: 'usd', label: 'USD' },
  { id: 'usdt', label: 'USDT' },
  { id: 'usdc', label: 'USDC' },
]

export function useDolarProveedoresState() {
  const [asset, setAsset] = useState<ComparaDolarAsset>('usd')
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)

  const providersQ = useComparaDolarProviders(asset)
  const providers = useMemo(() => providersQ.data ?? [], [providersQ.data])

  const bestBuy = useMemo(() => bestBid(providers), [providers])
  const bestSell = useMemo(() => bestAsk(providers), [providers])

  const activeSlug =
    selectedSlug && providers.some((p) => p.slug === selectedSlug)
      ? selectedSlug
      : (bestSell?.slug ??
        providers.find((p) => !p.stale)?.slug ??
        providers[0]?.slug ??
        null)

  const historyQ = useComparaDolarHistory(asset, activeSlug)

  const updatedAt = providers
    .map((p) => p.lastSeenAt)
    .filter((x): x is string => Boolean(x))
    .sort()
    .at(-1)

  return {
    asset,
    setAsset,
    setSelectedSlug,
    providersQ,
    providers,
    bestBuy,
    bestSell,
    activeSlug,
    historyQ,
    updatedAt,
  }
}

export function DolarProveedoresTablePanel({
  state,
}: {
  state: ReturnType<typeof useDolarProveedoresState>
}) {
  const {
    asset,
    setAsset,
    setSelectedSlug,
    providersQ,
    providers,
    bestBuy,
    bestSell,
    activeSlug,
    updatedAt,
  } = state

  const columns = useMemo<ColumnDef<ComparaDolarProvider>[]>(
    () => [
      {
        id: 'provider',
        header: 'Proveedor',
        accessorFn: (r) => providerLabel(r),
        cell: ({ row }) => {
          const p = row.original
          const active = p.slug === activeSlug
          return (
            <button
              type="button"
              className={cn('text-left hover:underline', active && 'font-medium')}
              onClick={() => setSelectedSlug(p.slug)}
            >
              {providerLabel(p)}
            </button>
          )
        },
      },
      {
        accessorKey: 'usdType',
        header: 'Tipo',
        cell: ({ getValue }) => getValue<string | null | undefined>() ?? '—',
      },
      {
        accessorKey: 'bid',
        header: 'Compra',
        meta: { align: 'right', numeric: true },
        cell: ({ row, getValue }) => {
          const v = getValue<number | null>()
          if (v == null) return '—'
          const best = bestBuy?.slug === row.original.slug
          return (
            <span
              className={cn(
                'font-mono tabular-nums',
                best && 'text-positive font-medium',
              )}
            >
              {formatNumber(v)}
              {best ? ' ★' : ''}
            </span>
          )
        },
      },
      {
        accessorKey: 'ask',
        header: 'Venta',
        meta: { align: 'right', numeric: true },
        cell: ({ row, getValue }) => {
          const v = getValue<number | null>()
          if (v == null) return '—'
          const best = bestSell?.slug === row.original.slug
          return (
            <span
              className={cn(
                'font-mono tabular-nums',
                best && 'text-positive font-medium',
              )}
            >
              {formatNumber(v)}
              {best ? ' ★' : ''}
            </span>
          )
        },
      },
      {
        id: 'spread',
        header: 'Spread %',
        accessorFn: (r) => spreadPct(r),
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'pct_variation',
        header: 'Δ%',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null | undefined>()
          return v == null ? '—' : <ChangeCell value={v} asPercent asRatio={false} />
        },
      },
      {
        id: 'flags',
        header: 'Flags',
        cell: ({ row }) => {
          const p = row.original
          const flags = [
            p.is24x7 ? '24×7' : null,
            p.isBank ? 'banco' : null,
            p.stale ? 'stale' : null,
          ].filter(Boolean)
          return (
            <span className="text-muted-foreground font-mono text-[10px]">
              {flags.length ? flags.join(' · ') : '—'}
            </span>
          )
        },
      },
    ],
    [activeSlug, bestBuy?.slug, bestSell?.slug, setSelectedSlug],
  )

  return (
    <DashboardPanel
      title="Dólar por proveedor"
      description="ComparaDólar · compra (bid) / venta (ask) · ★ mejor"
      tabs={ASSET_TABS}
      activeTab={asset}
      onTabChange={(id) => {
        setAsset(id as ComparaDolarAsset)
        setSelectedSlug(null)
      }}
      loading={providersQ.isLoading}
      error={providersQ.isError ? 'No se pudo cargar ComparaDólar' : null}
      empty={!providersQ.isLoading && !providersQ.isError && providers.length === 0}
      sourceName={COMPARADOLAR_SOURCE.agency}
      sourceUrl={COMPARADOLAR_ENDPOINTS.asset(asset)}
      updatedAt={updatedAt}
      updatedAtLabel="act."
      updatedAtPattern="dd/MM HH:mm"
    >
      <DashboardTable
        data={providers}
        columns={columns}
        initialSorting={[{ id: 'ask', desc: false }]}
      />
    </DashboardPanel>
  )
}

export function DolarProveedoresHistoryPanel({
  state,
}: {
  state: ReturnType<typeof useDolarProveedoresState>
}) {
  const { asset, providers, activeSlug, historyQ } = state

  const historySeries = useMemo(() => {
    const pts = historyQ.data ?? []
    if (!pts.length) return []
    return [
      {
        id: 'ask',
        name: 'Venta (ask)',
        type: 'line' as const,
        data: pts.map((p) => ({ date: p.timestamp.slice(0, 10), value: p.ask })),
      },
      {
        id: 'bid',
        name: 'Compra (bid)',
        type: 'line' as const,
        data: pts.map((p) => ({ date: p.timestamp.slice(0, 10), value: p.bid })),
      },
    ]
  }, [historyQ.data])

  const label = activeSlug
    ? providerLabel(
        providers.find((p) => p.slug === activeSlug) ?? {
          slug: activeSlug,
          bid: null,
          ask: null,
        },
      )
    : null

  return (
    <DashboardPanel
      title="Histórico proveedor"
      description={
        label ? `${label} · ${asset.toUpperCase()}` : 'Seleccioná un proveedor'
      }
      loading={Boolean(activeSlug) && historyQ.isLoading}
      error={historyQ.isError ? 'No se pudo cargar histórico' : null}
      empty={
        !historyQ.isLoading &&
        !historyQ.isError &&
        historySeries.every((s) => s.data.length === 0)
      }
      emptyMessage={activeSlug ? 'Sin histórico' : 'Elegí un proveedor'}
      sourceName={COMPARADOLAR_SOURCE.agency}
      sourceUrl={
        activeSlug
          ? COMPARADOLAR_ENDPOINTS.history(asset, activeSlug)
          : COMPARADOLAR_ENDPOINTS.asset(asset)
      }
    >
      <TimeSeriesChart series={historySeries} height={220} formatValue={formatArsPrice} />
    </DashboardPanel>
  )
}
