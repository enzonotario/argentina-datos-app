import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
} from '@/components/layout/DashboardGrid'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ChangeCell, DashboardTable } from '@/components/tables/DashboardTable'
import { AlVsGdPanel } from '@/features/economia/components/AlVsGdPanel'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { DownloadCsvButton } from '@/features/economia/components/DownloadCsvButton'
import { filterByRange } from '@/features/economia/lib/range'
import { useArgBonds, useBondHistory } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import {
  BONOS_USD_BASES,
  bonosUsdPairs,
  ECONOMIA_ENDPOINTS,
  ECONOMIA_SOURCES,
} from '@/services/economia'
import type { BonoUsdPairRow, BonoUsdRow, ChartRange } from '@/types/economia'
import { CHART_RANGES } from '@/types/economia'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'

const DEFAULT_HISTORY = 'AL30D'

export function BonosUsdPage() {
  const [historyTicker, setHistoryTicker] = useState(DEFAULT_HISTORY)
  const [histRange, setHistRange] = useState<ChartRange>('1A')
  const bonds = useArgBonds()
  const history = useBondHistory(historyTicker)

  const rows = useMemo(() => bonds.data ?? [], [bonds.data])
  const pairs = useMemo(() => bonosUsdPairs(rows), [rows])

  const bonarRows = useMemo(
    () => rows.filter((r) => r.familia === 'Bonar'),
    [rows],
  )
  const globalRows = useMemo(
    () => rows.filter((r) => r.familia === 'Global'),
    [rows],
  )

  const columns = useMemo<ColumnDef<BonoUsdRow>[]>(
    () => [
      { accessorKey: 'ticker', header: 'Ticker' },
      {
        accessorKey: 'maturityYear',
        header: 'Vto',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => String(getValue<number>()),
      },
      {
        accessorKey: 'last',
        header: 'Last USD',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'pctChange',
        header: 'Δ%',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <ChangeCell value={getValue<number>()} asPercent asRatio={false} />
        ),
      },
      {
        accessorKey: 'bid',
        header: 'Bid',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'ask',
        header: 'Ask',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
    ],
    [],
  )

  const pairColumns = useMemo<ColumnDef<BonoUsdPairRow>[]>(
    () => [
      {
        accessorKey: 'maturityYear',
        header: 'Vto',
        cell: ({ getValue }) => String(getValue<number>()),
      },
      {
        id: 'pair',
        header: 'Par',
        cell: ({ row }) => `${row.original.alTicker} / ${row.original.gdTicker}`,
      },
      {
        accessorKey: 'alPrice',
        header: 'AL/AE',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v, { maximumFractionDigits: 2 })
        },
      },
      {
        accessorKey: 'gdPrice',
        header: 'GD',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v, { maximumFractionDigits: 2 })
        },
      },
      {
        accessorKey: 'spreadPct',
        header: 'Spread GD−AL %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : <ChangeCell value={v} asPercent asRatio={false} />
        },
      },
    ],
    [],
  )

  const priceByMaturity = useMemo(() => {
    return [
      {
        id: 'al',
        name: 'Bonar (AL/AE)',
        type: 'bar' as const,
        data: pairs
          .filter((p) => p.alPrice != null)
          .map((p) => ({ date: String(p.maturityYear), value: p.alPrice as number })),
      },
      {
        id: 'gd',
        name: 'Global (GD)',
        type: 'bar' as const,
        data: pairs
          .filter((p) => p.gdPrice != null)
          .map((p) => ({ date: String(p.maturityYear), value: p.gdPrice as number })),
      },
    ]
  }, [pairs])

  const spreadSeries = useMemo(
    () => [
      {
        id: 'spread',
        name: 'Spread GD−AL %',
        type: 'bar' as const,
        data: pairs
          .filter((p) => p.spreadPct != null)
          .map((p) => ({ date: String(p.maturityYear), value: p.spreadPct as number })),
      },
    ],
    [pairs],
  )

  const historySeries = useMemo(() => {
    const points = (history.data ?? []).map((p) => ({ fecha: p.date, valor: p.c }))
    return [
      {
        id: 'close',
        name: `${historyTicker} close`,
        type: 'area' as const,
        data: filterByRange(points, histRange).map((p) => ({
          date: p.fecha,
          value: p.valor,
        })),
      },
    ]
  }, [history.data, historyTicker, histRange])

  const tickerOptions = useMemo(() => {
    const bases = [...BONOS_USD_BASES.bonar, ...BONOS_USD_BASES.global]
    return bases.map((b) => `${b}D`)
  }, [])

  const csvRows = rows.map((r) => ({
    ticker: r.ticker,
    familia: r.familia,
    last: r.last,
    pctChange: r.pctChange,
    bid: r.bid,
    ask: r.ask,
  }))

  const loading = bonds.isLoading
  const error = bonds.isError
  const empty = !loading && !error && rows.length === 0

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Bonos USD</h1>
          <p className="text-muted-foreground text-xs">
            Soberanos hard-currency (serie D = USD MEP). Precios únicamente — sin TIR
            (no hay cronograma de cash-flows). Data912 · indicativo · solo precio.
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <DownloadCsvButton
          filename="bonos-usd-mep.csv"
          rows={csvRows}
          disabled={rows.length === 0}
        />
        <a
          href={ECONOMIA_ENDPOINTS.data912Bonds}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
        >
          API raw
        </a>
      </div>

      <DashboardGrid>
        <DashboardRow>
          <DashboardCell span={6}>
            <DashboardPanel
              title="Bonares (ley local)"
              description="Serie D · USD MEP · Data912 · indicativo · solo precio"
              loading={loading}
              error={error ? 'No se pudo cargar bonos Data912' : null}
              empty={!loading && !error && bonarRows.length === 0}
              sourceName={ECONOMIA_SOURCES.bonosUsd.agency}
              sourceUrl={ECONOMIA_SOURCES.bonosUsd.url}
            >
              <DashboardTable
                data={bonarRows}
                columns={columns}
                initialSorting={[{ id: 'maturityYear', desc: false }]}
              />
            </DashboardPanel>
          </DashboardCell>
          <DashboardCell span={6}>
            <DashboardPanel
              title="Globales (ley NY)"
              description="Serie D · USD MEP · Data912 · indicativo · solo precio"
              loading={loading}
              error={error ? 'No se pudo cargar bonos Data912' : null}
              empty={!loading && !error && globalRows.length === 0}
              sourceName={ECONOMIA_SOURCES.bonosUsd.agency}
              sourceUrl={ECONOMIA_SOURCES.bonosUsd.url}
            >
              <DashboardTable
                data={globalRows}
                columns={columns}
                initialSorting={[{ id: 'maturityYear', desc: false }]}
              />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <AlVsGdPanel actions={null} />
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={6}>
            <DashboardPanel
              title="Precio por vencimiento"
              description="AL/AE vs GD (USD MEP) · sin TIR"
              loading={loading}
              error={error ? 'No se pudo cargar bonos Data912' : null}
              empty={empty}
              sourceName={ECONOMIA_SOURCES.bonosUsd.agency}
              sourceUrl={ECONOMIA_SOURCES.bonosUsd.url}
            >
              <TimeSeriesChart series={priceByMaturity} height={240} />
            </DashboardPanel>
          </DashboardCell>
          <DashboardCell span={6}>
            <DashboardPanel
              title="Spread GD − AL %"
              description="(GD − AL) / AL · precios spot"
              loading={loading}
              error={error ? 'No se pudo cargar bonos Data912' : null}
              empty={empty}
              sourceName={ECONOMIA_SOURCES.bonosUsd.agency}
              sourceUrl={ECONOMIA_SOURCES.bonosUsd.url}
            >
              <TimeSeriesChart series={spreadSeries} height={240} showLegend={false} />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={5}>
            <DashboardPanel
              title="Pares AL/AE vs GD"
              description="Spread % sobre precio"
              loading={loading}
              error={error ? 'No se pudo cargar bonos Data912' : null}
              empty={empty}
              sourceName={ECONOMIA_SOURCES.bonosUsd.agency}
              sourceUrl={ECONOMIA_SOURCES.bonosUsd.url}
            >
              <DashboardTable
                data={pairs}
                columns={pairColumns}
                initialSorting={[{ id: 'maturityYear', desc: false }]}
              />
            </DashboardPanel>
          </DashboardCell>
          <DashboardCell span={7}>
            <DashboardPanel
              title={`Histórico ${historyTicker}`}
              panelKey="historico-bono"
              description="Cierre diario · Data912 historical/bonds · indicativo"
              loading={history.isLoading}
              error={history.isError ? 'No se pudo cargar histórico' : null}
              empty={
                !history.isLoading &&
                !history.isError &&
                historySeries[0]!.data.length === 0
              }
              sourceName={ECONOMIA_SOURCES.bonosUsd.agency}
              sourceUrl={ECONOMIA_ENDPOINTS.data912BondHistory(historyTicker)}
              actions={
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    className="border-border bg-background text-foreground h-6 rounded-sm border px-1 font-mono text-[10px]"
                    value={historyTicker}
                    onChange={(e) => setHistoryTicker(e.target.value)}
                    aria-label="Ticker histórico"
                  >
                    {tickerOptions.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <SegmentedTabs
                    tabs={CHART_RANGES}
                    value={histRange}
                    onChange={(id) => setHistRange(id as ChartRange)}
                    aria-label="Rango histórico"
                  />
                </div>
              }
            >
              <TimeSeriesChart series={historySeries} height={240} showLegend={false} />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>

      <SourceMetaBlock
        meta={{
          ...ECONOMIA_SOURCES.bonosUsd,
          lastDataDate: null,
        }}
      />
    </div>
  )
}
