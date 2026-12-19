import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { ExternalLink, Info } from 'lucide-react'
import { TimeSeriesChart, type TimeSeriesSeries } from '@/components/charts/TimeSeriesChart'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { MetricCard } from '@/components/metrics/MetricCard'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { PersonAvatar } from '@/components/PersonAvatar'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { filterByRange } from '@/features/economia/lib/range'
import { GobiernoSubnav } from '@/features/gobierno/components/GobiernoSubnav'
import {
  usePolymarketArgentina,
  usePolymarketHistories,
  type OptionHistory,
} from '@/hooks/gobierno'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { formatDate, formatNumber, formatProbability } from '@/lib/format'
import { isPersonLabel, personaImageUrl } from '@/lib/personas'
import {
  changePpOverDays,
  ELECTION_EVENT_SLUG,
  POLYMARKET_SITE,
  polymarketSource,
} from '@/services/polymarket'
import type { ChartRange } from '@/types/economia'
import type { PolymarketEventSummary, PolymarketOption } from '@/types/polymarket'

const KPI_COUNT = 4
const HISTORY_RANGES: { id: ChartRange; label: string }[] = [
  { id: '1M', label: '1M' },
  { id: '6M', label: '6M' },
  { id: '1A', label: '1A' },
  { id: 'MAX', label: 'MAX' },
]
/** Lines 6–8 (theme palette has five chart tokens). */
const EXTRA_LINE_COLORS = ['#0ea5e9', '#64748b', '#db2777']

const ELECTION_SOURCE = polymarketSource(ELECTION_EVENT_SLUG)

/** Percent axis/tooltip labels: "56,5 %". */
function formatPct(value: number): string {
  return `${formatNumber(value, { maximumFractionDigits: 1 })} %`
}

/** Traded volume in USD: "1,9 M", "175 mil", "8,6 mil". */
function formatUsdVolume(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1e6) return `${formatNumber(value / 1e6, { maximumFractionDigits: 1 })} M`
  if (abs >= 1e3) {
    const digits = abs >= 1e4 ? 0 : 1
    return `${formatNumber(value / 1e3, { maximumFractionDigits: digits })} mil`
  }
  return formatNumber(value, { maximumFractionDigits: 0 })
}

function roundTo1(value: number): number {
  return Math.round(value * 10) / 10
}

export function EleccionesPage() {
  const [range, setRange] = useState<ChartRange>('6M')
  const markets = usePolymarketArgentina()
  const history = usePolymarketHistories(markets.chartOptions)
  const tokens = useChartThemeTokens()

  const updatedAt = markets.dataUpdatedAt ? new Date(markets.dataUpdatedAt) : undefined
  const errorMessage = markets.isError ? 'No se pudo cargar Polymarket' : null
  const noElection = !markets.isLoading && !markets.isError && !markets.election

  const historyByMarket = useMemo(
    () => new Map(history.histories.map((h) => [h.option.marketId, h.points])),
    [history.histories],
  )

  const kpis = markets.options.slice(0, KPI_COUNT)

  const barItems = useMemo(
    () =>
      markets.chartOptions.map((o, i) => ({
        label: o.label,
        value: roundTo1(o.probability * 100),
        highlight: i === 0,
      })),
    [markets.chartOptions],
  )

  const lineColors = useMemo(
    () => [
      tokens.chart1,
      tokens.chart2,
      tokens.chart3,
      tokens.chart4,
      tokens.chart5,
      ...EXTRA_LINE_COLORS,
    ],
    [tokens],
  )

  const lineSeries = useMemo<TimeSeriesSeries[]>(
    () =>
      orderedHistories(markets.chartOptions, history.histories).map((h, i) => ({
        id: h.option.marketId,
        name: h.option.label,
        type: 'line' as const,
        color: lineColors[i % lineColors.length],
        data: filterByRange(
          h.points.map((p) => ({ date: p.date, value: roundTo1(p.probability * 100) })),
          range,
        ),
      })),
    [markets.chartOptions, history.histories, lineColors, range],
  )

  const seriesEndImages = useMemo(() => {
    const urls: Record<string, string> = {}
    for (const s of lineSeries) {
      if (!isPersonLabel(s.name)) continue
      const url = personaImageUrl(s.name)
      if (url) urls[s.name] = url
    }
    return urls
  }, [lineSeries])

  const columns = useMemo<ColumnDef<PolymarketEventSummary>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Mercado',
        cell: ({ row }) => (
          <a
            href={row.original.url}
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground inline-flex min-w-56 items-start gap-1 underline decoration-dotted underline-offset-2 hover:decoration-solid"
          >
            <span>{row.original.title}</span>
            <ExternalLink className="text-muted-foreground mt-0.5 size-2.5 shrink-0" />
          </a>
        ),
      },
      {
        id: 'leader',
        accessorFn: (r) => r.leader?.label ?? '',
        header: 'Opción líder',
        cell: ({ row }) => {
          const label = row.original.leader?.label
          return (
            <span className="text-muted-foreground inline-flex items-center gap-1.5 whitespace-nowrap">
              {label && isPersonLabel(label) ? (
                <PersonAvatar name={label} size="sm" />
              ) : null}
              {label ?? '—'}
            </span>
          )
        },
      },
      {
        id: 'probability',
        accessorFn: (r) => r.leader?.probability ?? 0,
        header: 'Prob.',
        meta: { align: 'right', numeric: true },
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {row.original.leader ? formatProbability(row.original.leader.probability) : '—'}
          </span>
        ),
      },
      {
        id: 'volume',
        accessorFn: (r) => r.volume ?? 0,
        header: 'Volumen (USD)',
        meta: { align: 'right', numeric: true },
        cell: ({ row }) =>
          row.original.volume == null ? '—' : formatUsdVolume(row.original.volume),
      },
      {
        id: 'endDate',
        accessorFn: (r) => r.endDate ?? '',
        header: 'Cierre',
        meta: { align: 'right', numeric: true },
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {row.original.endDate ? formatDate(row.original.endDate) : '—'}
          </span>
        ),
      },
    ],
    [],
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div className="space-y-1">
          <h1 className="text-sm font-semibold tracking-tight">Elecciones 2027</h1>
          <p className="text-muted-foreground max-w-2xl text-xs">
            Mercados de predicción de Polymarket sobre la elección presidencial de 2027 y
            otros eventos de Argentina.
          </p>
          <p className="text-muted-foreground flex max-w-2xl items-start gap-1 text-[11px]">
            <Info aria-hidden className="mt-px size-3 shrink-0" />
            <span>
              Las probabilidades surgen de los precios de un mercado de predicción, no de
              encuestas: reflejan apuestas con dinero real y pueden cambiar rápido.
            </span>
          </p>
        </div>
        <GobiernoSubnav />
      </div>

      <DashboardGrid>
        <DashboardRow height={KPI_ROW_HEIGHT}>
          {(kpis.length ? kpis : placeholders(KPI_COUNT)).map((o, i) => (
            <DashboardCell key={o?.marketId ?? i} span={3}>
              <CandidateCard
                rank={i + 1}
                option={o}
                history={o ? historyByMarket.get(o.marketId) : undefined}
                loading={markets.isLoading}
                error={markets.isError}
              />
            </DashboardCell>
          ))}
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={5}>
            <DashboardPanel
              title="Ganador presidencial 2027"
              panelKey="elecciones-probabilidades"
              description="Probabilidad actual por candidato (≥ 1 %)"
              loading={markets.isLoading}
              error={errorMessage}
              empty={noElection || (!markets.isLoading && barItems.length === 0)}
              sources={[ELECTION_SOURCE]}
              updatedAt={updatedAt}
              updatedAtShowTime
            >
              <ProbabilityBarList items={barItems} />
            </DashboardPanel>
          </DashboardCell>
          <DashboardCell span={7}>
            <DashboardPanel
              title="Evolución de las probabilidades"
              panelKey="elecciones-evolucion"
              description="Precio diario del «Sí» por candidato, en %"
              loading={markets.isLoading || (history.isLoading && lineSeries.length === 0)}
              error={errorMessage ?? (history.isError ? 'No se pudo cargar el historial' : null)}
              empty={
                noElection ||
                (!markets.isLoading && !history.isLoading && lineSeries.length === 0)
              }
              sources={[ELECTION_SOURCE]}
              updatedAt={updatedAt}
              updatedAtShowTime
              actions={
                <SegmentedTabs
                  tabs={HISTORY_RANGES}
                  value={range}
                  onChange={(id) => setRange(id as ChartRange)}
                  aria-label="Rango"
                />
              }
            >
              <div className="space-y-2">
                <TimeSeriesChart
                  series={lineSeries}
                  height={256}
                  showLegend={false}
                  unionDates
                  yMin={0}
                  formatValue={formatPct}
                  seriesEndImages={seriesEndImages}
                />
                <ul className="flex flex-wrap gap-x-3 gap-y-1 px-1 font-mono text-[10px]">
                  {lineSeries.map((s) => (
                    <li key={s.id} className="inline-flex items-center gap-1">
                      <span
                        aria-hidden
                        className="inline-block h-1.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: s.color }}
                      />
                      {isPersonLabel(s.name) ? (
                        <PersonAvatar name={s.name} size="sm" />
                      ) : null}
                      <span className="text-muted-foreground">{s.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <DashboardPanel
              title="Otros mercados sobre Argentina"
              panelKey="elecciones-otros-mercados"
              description="Eventos abiertos con la etiqueta Argentina · en mercados Sí/No se muestra la probabilidad del «Sí»"
              loading={markets.isLoading}
              error={errorMessage}
              empty={!markets.isLoading && !markets.isError && markets.others.length === 0}
              emptyMessage="Sin otros mercados abiertos"
              sources={[{ name: 'Polymarket', url: `${POLYMARKET_SITE}/predictions/argentina` }]}
              updatedAt={updatedAt}
              updatedAtShowTime
            >
              <DashboardTable
                data={markets.others}
                columns={columns}
                initialSorting={[{ id: 'volume', desc: true }]}
              />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>
    </div>
  )
}

function placeholders(n: number): Array<PolymarketOption | null> {
  return Array.from({ length: n }, () => null)
}

/** Keep the chart in probability order regardless of query completion order. */
function orderedHistories(
  options: readonly PolymarketOption[],
  histories: readonly OptionHistory[],
): OptionHistory[] {
  const byId = new Map(histories.map((h) => [h.option.marketId, h]))
  return options.flatMap((o) => {
    const h = byId.get(o.marketId)
    return h && h.points.length ? [h] : []
  })
}

function CandidateCard({
  rank,
  option,
  history,
  loading,
  error,
}: {
  rank: number
  option: PolymarketOption | null
  history: OptionHistory['points'] | undefined
  loading: boolean
  error: boolean
}) {
  const change =
    option && history ? changePpOverDays(history, option.probability, 7) : null
  const footer = error
    ? 'Error de fuente'
    : !option
      ? loading
        ? 'Cargando…'
        : 'Sin datos'
      : change == null
        ? 'Probabilidad de ganar'
        : 'Cambio vs. hace 7 días'

  return (
    <MetricCard
      label={option ? `${rank}.º · ${option.label}` : `${rank}.º candidato`}
      leading={
        option && isPersonLabel(option.label) ? (
          <PersonAvatar name={option.label} size="sm" />
        ) : undefined
      }
      panelKey={`elecciones-candidato-${rank}`}
      value={option ? roundTo1(option.probability * 100) : 0}
      unit="%"
      change={change == null ? undefined : roundTo1(change)}
      changeAsPercent={false}
      changeSuffix="pp"
      footer={footer}
      sources={[ELECTION_SOURCE]}
    />
  )
}

interface ProbabilityBarItem {
  label: string
  value: number
  highlight?: boolean
}

/** HTML probability bars so portraits can sit next to candidate names. */
function ProbabilityBarList({ items }: { items: ProbabilityBarItem[] }) {
  const max = Math.max(...items.map((item) => item.value), 1)

  return (
    <ul className="flex flex-col gap-1.5 py-1">
      {items.map((item) => (
        <li key={item.label} className="flex min-w-0 items-center gap-2">
          {isPersonLabel(item.label) ? (
            <PersonAvatar name={item.label} size="sm" />
          ) : (
            <span className="size-5 shrink-0" aria-hidden />
          )}
          <span
            className="text-foreground w-40 shrink-0 truncate font-mono text-[10px]"
            title={item.label}
          >
            {item.label}
          </span>
          <div className="bg-muted h-2 min-w-0 flex-1 overflow-hidden rounded-sm">
            <div
              className={item.highlight ? 'bg-chart-2 h-full rounded-sm' : 'bg-chart-1 h-full rounded-sm'}
              style={{ width: `${Math.max(0, (item.value / max) * 100)}%` }}
            />
          </div>
          <span className="text-muted-foreground w-14 shrink-0 text-right font-mono text-[10px]">
            {formatPct(item.value)}
          </span>
        </li>
      ))}
    </ul>
  )
}
