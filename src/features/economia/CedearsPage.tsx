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
import { useArgCedears } from '@/hooks/economia'
import { formatAxisCompact, formatNumber } from '@/lib/format'
import {
  ECONOMIA_ENDPOINTS,
  ECONOMIA_SOURCES,
  filterCedears,
  quoteMovers,
} from '@/services/economia'
import type { CedearCurrencyFilter, Data912Quote } from '@/types/economia'

const CURRENCY_TABS: { id: CedearCurrencyFilter; label: string }[] = [
  { id: 'ARS', label: 'ARS' },
  { id: 'D', label: 'USD MEP (D)' },
  { id: 'C', label: 'CCL (C)' },
]

export function CedearsPage() {
  const query = useArgCedears()
  const [currency, setCurrency] = useState<CedearCurrencyFilter>('ARS')
  const [q, setQ] = useState('')

  const rows = useMemo(
    () => filterCedears(query.data ?? [], currency),
    [query.data, currency],
  )

  const visible = useMemo(() => {
    const needle = q.trim().toUpperCase()
    if (!needle) return rows
    return rows.filter((r) => r.symbol.includes(needle))
  }, [rows, q])

  const movers = useMemo(() => quoteMovers(rows, 5), [rows])
  const pctUp = useMemo(() => {
    if (!rows.length) return null
    const up = rows.filter((r) => r.pct_change > 0).length
    return (up / rows.length) * 100
  }, [rows])
  const mayorSuba = movers.gainers[0] ?? null
  const mayorBaja = movers.losers[0] ?? null

  const columns = useMemo<ColumnDef<Data912Quote>[]>(
    () => [
      { accessorKey: 'symbol', header: 'Ticker' },
      {
        accessorKey: 'c',
        header: currency === 'ARS' ? 'Último ARS' : 'Último',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'pct_change',
        header: 'Var %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <ChangeCell value={getValue<number>()} asPercent asRatio={false} />
        ),
      },
      {
        accessorKey: 'px_bid',
        header: 'Bid',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'px_ask',
        header: 'Ask',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'v',
        header: 'Volumen',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatAxisCompact(getValue<number>()),
      },
    ],
    [currency],
  )

  const moverColumns = useMemo<ColumnDef<Data912Quote>[]>(
    () => [
      { accessorKey: 'symbol', header: 'Ticker' },
      {
        accessorKey: 'pct_change',
        header: 'Var %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <ChangeCell value={getValue<number>()} asPercent asRatio={false} />
        ),
      },
      {
        accessorKey: 'c',
        header: 'Último',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'v',
        header: 'Vol',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatAxisCompact(getValue<number>()),
      },
    ],
    [],
  )

  const csvRows = visible.map((r) => ({
    ticker: r.symbol,
    last: r.c,
    pctChange: r.pct_change,
    bid: r.px_bid,
    ask: r.px_ask,
    volume: r.v,
  }))

  const loading = query.isLoading
  const error = query.isError
  const empty = !loading && !error && visible.length === 0
  const sources = [
    {
      name: ECONOMIA_SOURCES.cedears.agency,
      url: ECONOMIA_SOURCES.cedears.url,
    },
  ]

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            <GlossaryText text="CEDEARs" />
          </h1>
          <p className="text-muted-foreground text-xs">
            <GlossaryText text="Certificados de depósito · Data912 · indicativo · precios únicamente (sin ratios fundamentales)." />
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <DownloadCsvButton
          filename="cedears.csv"
          rows={csvRows}
          disabled={visible.length === 0}
        />
        <a
          href={ECONOMIA_ENDPOINTS.data912Cedears}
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
              label="Cantidad"
              loading={loading}
              error={error}
              value={rows.length || undefined}
              format="number"
              unit="tickers"
              footer={
                currency === 'ARS'
                  ? 'ARS'
                  : currency === 'D'
                    ? 'USD MEP'
                    : 'CCL'
              }
              sources={sources}
            />
          </DashboardCell>
          <DashboardCell span={3}>
            <KpiSlot
              label="% en suba"
              loading={loading}
              error={error}
              value={pctUp ?? undefined}
              unit="%"
              footer="sobre el total"
              sources={sources}
            />
          </DashboardCell>
          <DashboardCell span={3}>
            <KpiSlot
              label="Mayor suba"
              loading={loading}
              error={error}
              value={mayorSuba?.pct_change}
              unit="%"
              change={mayorSuba?.pct_change}
              changeAsPercent
              changeAsRatio={false}
              footer={mayorSuba?.symbol ?? '—'}
              footerTitle={mayorSuba?.symbol}
              sources={sources}
            />
          </DashboardCell>
          <DashboardCell span={3}>
            <KpiSlot
              label="Mayor baja"
              loading={loading}
              error={error}
              value={mayorBaja?.pct_change}
              unit="%"
              change={mayorBaja?.pct_change}
              changeAsPercent
              changeAsRatio={false}
              footer={mayorBaja?.symbol ?? '—'}
              footerTitle={mayorBaja?.symbol}
              sources={sources}
            />
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={6}>
            <DashboardPanel
              title="Mayores subas"
              description="Var % · solo con volumen &gt; 0"
              loading={loading}
              error={error ? 'No se pudo cargar CEDEARs' : null}
              empty={!loading && !error && movers.gainers.length === 0}
              sourceName={ECONOMIA_SOURCES.cedears.agency}
              sourceUrl={ECONOMIA_SOURCES.cedears.url}
            >
              <DashboardTable
                data={movers.gainers}
                columns={moverColumns}
                initialSorting={[{ id: 'pct_change', desc: true }]}
              />
            </DashboardPanel>
          </DashboardCell>
          <DashboardCell span={6}>
            <DashboardPanel
              title="Mayores bajas"
              description="Var % · solo con volumen &gt; 0"
              loading={loading}
              error={error ? 'No se pudo cargar CEDEARs' : null}
              empty={!loading && !error && movers.losers.length === 0}
              sourceName={ECONOMIA_SOURCES.cedears.agency}
              sourceUrl={ECONOMIA_SOURCES.cedears.url}
            >
              <DashboardTable
                data={movers.losers}
                columns={moverColumns}
                initialSorting={[{ id: 'pct_change', desc: false }]}
              />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <DashboardPanel
              title="Tabla de CEDEARs"
              description="Ordenable · Data912 · indicativo"
              loading={loading}
              error={error ? 'No se pudo cargar CEDEARs' : null}
              empty={empty}
              sourceName={ECONOMIA_SOURCES.cedears.agency}
              sourceUrl={ECONOMIA_SOURCES.cedears.url}
              actions={
                <div className="flex flex-wrap items-center gap-2">
                  <SegmentedTabs
                    tabs={CURRENCY_TABS}
                    value={currency}
                    onChange={(id) => setCurrency(id as CedearCurrencyFilter)}
                    aria-label="Moneda CEDEAR"
                  />
                  <Input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Buscar ticker…"
                    className="h-6 max-w-[10rem] font-mono text-[11px]"
                    aria-label="Buscar CEDEAR"
                  />
                </div>
              }
            >
              <div className="max-h-[36rem] overflow-y-auto">
                <DashboardTable
                  data={visible}
                  columns={columns}
                  initialSorting={[{ id: 'v', desc: true }]}
                />
              </div>
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>

      <SourceMetaBlock
        meta={{
          ...ECONOMIA_SOURCES.cedears,
          lastDataDate: null,
        }}
      />
    </div>
  )
}
