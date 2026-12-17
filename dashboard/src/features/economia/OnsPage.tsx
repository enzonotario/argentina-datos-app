import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ChangeCell, DashboardTable } from '@/components/tables/DashboardTable'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { Input } from '@/components/ui/input'
import { DownloadCsvButton } from '@/features/economia/components/DownloadCsvButton'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { KpiSlot } from '@/features/economia/components/KpiSlot'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { useArgCorp } from '@/hooks/economia'
import { formatAxisCompact, formatNumber } from '@/lib/format'
import {
  bidAskSpreadPct,
  ECONOMIA_ENDPOINTS,
  ECONOMIA_SOURCES,
  filterOns,
} from '@/services/economia'
import type { OnCurrencyFilter } from '@/types/economia'

const CURRENCY_TABS: { id: OnCurrencyFilter; label: string }[] = [
  { id: 'D', label: 'USD MEP (D)' },
  { id: 'C', label: 'CCL (C)' },
  { id: 'ARS', label: 'ARS (O)' },
  { id: 'ALL', label: 'Todas' },
]

interface OnRow {
  ticker: string
  last: number
  pctChange: number
  bid: number
  ask: number
  volume: number
  spreadPct: number | null
}

export function OnsPage() {
  const query = useArgCorp()
  const [currency, setCurrency] = useState<OnCurrencyFilter>('D')
  const [q, setQ] = useState('')

  const rows = useMemo(() => {
    const filtered = filterOns(query.data ?? [], currency)
    return filtered.map(
      (quote): OnRow => ({
        ticker: quote.symbol,
        last: quote.c,
        pctChange: quote.pct_change,
        bid: quote.px_bid,
        ask: quote.px_ask,
        volume: quote.v,
        spreadPct: bidAskSpreadPct(quote.px_bid, quote.px_ask),
      }),
    )
  }, [query.data, currency])

  const visible = useMemo(() => {
    const needle = q.trim().toUpperCase()
    if (!needle) return rows
    return rows.filter((r) => r.ticker.includes(needle))
  }, [rows, q])

  const traded = useMemo(() => rows.filter((r) => r.volume > 0), [rows])
  const countOperadas = traded.length
  const mayorSuba = useMemo(() => {
    if (!traded.length) return null
    return traded.reduce((a, b) => (a.pctChange >= b.pctChange ? a : b))
  }, [traded])
  const mayorBaja = useMemo(() => {
    if (!traded.length) return null
    return traded.reduce((a, b) => (a.pctChange <= b.pctChange ? a : b))
  }, [traded])
  const volumenTotal = useMemo(
    () => traded.reduce((sum, r) => sum + r.volume, 0),
    [traded],
  )

  const columns = useMemo<ColumnDef<OnRow>[]>(
    () => [
      { accessorKey: 'ticker', header: 'Ticker' },
      {
        accessorKey: 'last',
        header: 'Último',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'pctChange',
        header: 'Var %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <ChangeCell value={getValue<number>()} asPercent asRatio={false} />
        ),
      },
      {
        accessorKey: 'bid',
        header: 'Bid',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'ask',
        header: 'Ask',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'volume',
        header: 'Volumen',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatAxisCompact(getValue<number>()),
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
    [],
  )

  const csvRows = visible.map((r) => ({
    ticker: r.ticker,
    last: r.last,
    pctChange: r.pctChange,
    bid: r.bid,
    ask: r.ask,
    volume: r.volume,
    spreadPct: r.spreadPct,
  }))

  const loading = query.isLoading
  const error = query.isError
  const empty = !loading && !error && visible.length === 0
  const sources = [
    { name: ECONOMIA_SOURCES.ons.agency, url: ECONOMIA_SOURCES.ons.url },
  ]

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            Obligaciones negociables
          </h1>
          <p className="text-muted-foreground text-xs">
            <GlossaryText text="ONs corporativas · Data912 · indicativo · solo precio · sin TIR — sin flujos de fondos. Por defecto serie D (USD MEP, precio > 0)." />
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <DownloadCsvButton
          filename="ons-corp.csv"
          rows={csvRows}
          disabled={visible.length === 0}
        />
        <a
          href={ECONOMIA_ENDPOINTS.data912Corp}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
        >
          API raw
        </a>
      </div>

      <DashboardGrid>
        <DashboardRow height={KPI_ROW_HEIGHT}>
          <DashboardCell span={3}>
            <KpiSlot
              label="Operadas"
              loading={loading}
              error={error}
              value={countOperadas || undefined}
              format="number"
              unit="tickers"
              footer={`de ${rows.length} con precio`}
              sources={sources}
            />
          </DashboardCell>
          <DashboardCell span={3}>
            <KpiSlot
              label="Mayor suba"
              loading={loading}
              error={error}
              value={mayorSuba?.pctChange}
              unit="%"
              change={mayorSuba?.pctChange}
              changeAsPercent
              changeAsRatio={false}
              footer={mayorSuba?.ticker ?? '—'}
              footerTitle={mayorSuba?.ticker}
              sources={sources}
            />
          </DashboardCell>
          <DashboardCell span={3}>
            <KpiSlot
              label="Mayor baja"
              loading={loading}
              error={error}
              value={mayorBaja?.pctChange}
              unit="%"
              change={mayorBaja?.pctChange}
              changeAsPercent
              changeAsRatio={false}
              footer={mayorBaja?.ticker ?? '—'}
              footerTitle={mayorBaja?.ticker}
              sources={sources}
            />
          </DashboardCell>
          <DashboardCell span={3}>
            <KpiSlot
              label="Volumen total"
              loading={loading}
              error={error}
              value={volumenTotal || undefined}
              format="compact"
              footer="nominales operados"
              sources={sources}
            />
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <DashboardPanel
              title="Tabla de ONs"
              description="Sin TIR — sin flujos de fondos · Data912 · indicativo"
              loading={loading}
              error={error ? 'No se pudo cargar ONs Data912' : null}
              empty={empty}
              sourceName={ECONOMIA_SOURCES.ons.agency}
              sourceUrl={ECONOMIA_SOURCES.ons.url}
              actions={
                <div className="flex flex-wrap items-center gap-2">
                  <SegmentedTabs
                    tabs={CURRENCY_TABS}
                    value={currency}
                    onChange={(id) => setCurrency(id as OnCurrencyFilter)}
                    aria-label="Moneda ON"
                  />
                  <Input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Buscar ticker…"
                    className="h-6 max-w-[10rem] font-mono text-[11px]"
                    aria-label="Buscar ON"
                  />
                </div>
              }
            >
              <div className="max-h-[36rem] overflow-y-auto">
                <DashboardTable
                  data={visible}
                  columns={columns}
                  initialSorting={[{ id: 'volume', desc: true }]}
                />
              </div>
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>

      <SourceMetaBlock
        meta={{
          ...ECONOMIA_SOURCES.ons,
          lastDataDate: null,
        }}
      />
    </div>
  )
}
