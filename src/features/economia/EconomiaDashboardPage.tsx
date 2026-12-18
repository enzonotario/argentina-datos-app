import { absoluteChangeFromPercent } from '@/lib/change'
import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Link } from '@tanstack/react-router'
import { Activity, Banknote, BarChart3, Percent, Shield, TrendingUp } from 'lucide-react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { LastUpdated } from '@/components/metadata/LastUpdated'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ChangeCell, DashboardTable } from '@/components/tables/DashboardTable'
import { CotizacionesVsOficialPanel } from '@/features/economia/components/CotizacionesVsOficialPanel'
import { EmaeChartPanel } from '@/features/economia/components/EmaeChartPanel'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { InflacionChartPanel } from '@/features/economia/components/InflacionChartPanel'
import { TasasReferenciaPanel } from '@/features/economia/components/TasasReferenciaPanel'
import { KpiSlot } from '@/features/economia/components/KpiSlot'
import { ReservasChartPanel } from '@/features/economia/components/ReservasChartPanel'
import { RiesgoPaisChartPanel } from '@/features/economia/components/RiesgoPaisChartPanel'
import { TipoDeCambioChartPanel } from '@/features/economia/components/TipoDeCambioChartPanel'
import {
  useArgBonds,
  useArgStocks,
  useBcraMonetarioBundle,
  useBonosCer,
  useDolarCasa,
  useEmae,
  useEmaeOriginal,
  useInflacionInteranual,
  useInflacionMensual,
  useReservas,
  useRiesgoPais,
  useRiesgoPaisActual,
} from '@/hooks/economia'
import { formatDate, formatMillionScale, formatNumber } from '@/lib/format'
import {
  BCRA_MONETARIA_VARS,
  bonosUsdPairs,
  computeBrecha,
  DOLAR_PANEL_SOURCES,
  dolarLiveTimestamp,
  emaeYoySeries,
  ECONOMIA_ENDPOINTS,
  ECONOMIA_SOURCES,
  findBonoUsd,
  lastDolar,
  lastFechaValor,
  latestDolarQuotes,
  stockMovers,
} from '@/services/economia'
import type { BonoCer, BonoUsdRow, Data912Quote, DolarQuoteRow } from '@/types/economia'

function FxLiveStamp({
  point,
}: {
  point: { live?: true; fechaActualizacion?: string; fecha: string } | null
}) {
  if (!point) {
    return <span className="text-muted-foreground font-mono text-[10px]">—</span>
  }
  if (point.live && point.fechaActualizacion) {
    return (
      <LastUpdated date={point.fechaActualizacion} label="act." pattern="dd/MM HH:mm" />
    )
  }
  return (
    <span className="text-muted-foreground font-mono text-[10px]">
      {formatDate(point.fecha)}
    </span>
  )
}

function spark(
  points: Array<{ date: string; value: number }>,
  n = 24,
): Array<{ date: string; value: number }> {
  return points.slice(-n)
}

export function EconomiaDashboardPage() {
  const inflacion = useInflacionMensual()
  const inflacionYoY = useInflacionInteranual()
  const oficial = useDolarCasa('oficial')
  const blue = useDolarCasa('blue')
  const mep = useDolarCasa('bolsa')
  const ccl = useDolarCasa('contadoconliqui')
  const riesgo = useRiesgoPais()
  const riesgoActual = useRiesgoPaisActual()
  const reservas = useReservas()
  const emae = useEmae()
  const emaeOriginal = useEmaeOriginal()
  const bonos = useBonosCer()
  const bonosUsd = useArgBonds()
  const stocks = useArgStocks()
  const monetario = useBcraMonetarioBundle()

  const lastInf = lastFechaValor(inflacion.data ?? [])
  const lastYoY = lastFechaValor(inflacionYoY.data ?? [])
  const lastOficial = lastDolar(oficial.data ?? [])
  const lastBlue = lastDolar(blue.data ?? [])
  const lastMep = lastDolar(mep.data ?? [])
  const lastCcl = lastDolar(ccl.data ?? [])
  const lastReservas = reservas.data?.[reservas.data.length - 1]
  const lastEmae = (() => {
    const pts = emae.data ?? []
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i]
      if (p?.value != null) return p
    }
    return null
  })()
  const emaeYoy = emaeYoySeries(emaeOriginal.data ?? [])
  const lastEmaeYoy = emaeYoy[emaeYoy.length - 1] ?? null
  const fxLiveAt = dolarLiveTimestamp(lastOficial, lastBlue, lastMep, lastCcl)

  const brechaBlue = computeBrecha(lastBlue?.venta ?? NaN, lastOficial?.venta ?? NaN)
  const brechaMep = computeBrecha(lastMep?.venta ?? NaN, lastOficial?.venta ?? NaN)
  const brechaCcl = computeBrecha(lastCcl?.venta ?? NaN, lastOficial?.venta ?? NaN)

  const dollarQuotes = useMemo(() => {
    const merged = [
      ...(oficial.data ?? []),
      ...(blue.data ?? []),
      ...(mep.data ?? []),
      ...(ccl.data ?? []),
    ]
    return latestDolarQuotes(merged)
  }, [oficial.data, blue.data, mep.data, ccl.data])

  const quoteColumns = useMemo<ColumnDef<DolarQuoteRow>[]>(
    () => [
      {
        accessorKey: 'casa',
        header: 'Casa',
        cell: ({ getValue }) => {
          const casa = getValue<string>()
          const label =
            casa === 'bolsa' ? 'MEP' : casa === 'contadoconliqui' ? 'CCL' : casa
          return <span className="uppercase">{label}</span>
        },
      },
      {
        accessorKey: 'compra',
        header: 'Compra',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'venta',
        header: 'Venta',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'var1d',
        header: 'Var 1D',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : <ChangeCell value={v} asPercent asRatio={false} />
        },
      },
      {
        id: 'actualizado',
        header: 'Actualizado',
        cell: ({ row }) => {
          const q = row.original
          if (q.live && q.fechaActualizacion) {
            return (
              <LastUpdated
                date={q.fechaActualizacion}
                label="act."
                pattern="dd/MM HH:mm"
              />
            )
          }
          return formatDate(q.fecha)
        },
      },
    ],
    [],
  )

  const bondColumns = useMemo<ColumnDef<BonoCer>[]>(
    () => [
      { accessorKey: 'ticker', header: 'Ticker' },
      {
        accessorKey: 'precioArs',
        header: 'Precio',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'tirPorcentaje',
        header: 'TIR %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'fechaVencimiento',
        header: 'Vencimiento',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'volumen',
        header: 'Volumen',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 0 }),
      },
    ],
    [],
  )

  const usdBondColumns = useMemo<ColumnDef<BonoUsdRow>[]>(
    () => [
      { accessorKey: 'ticker', header: 'Ticker' },
      {
        accessorKey: 'last',
        header: 'Last',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'pctChange',
        header: 'Δ%',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <ChangeCell value={getValue<number>()} asPercent asRatio={false} />
        ),
      },
    ],
    [],
  )

  const stockColumns = useMemo<ColumnDef<Data912Quote>[]>(
    () => [
      { accessorKey: 'symbol', header: 'Ticker' },
      {
        accessorKey: 'c',
        header: 'Last',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'pct_change',
        header: 'Δ%',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <ChangeCell value={getValue<number>()} asPercent asRatio={false} />
        ),
      },
      {
        accessorKey: 'v',
        header: 'Vol',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 0 }),
      },
    ],
    [],
  )

  const al30d = findBonoUsd(bonosUsd.data ?? [], 'AL30D')
  const gd30d = findBonoUsd(bonosUsd.data ?? [], 'GD30D')
  const usdPairs = useMemo(() => bonosUsdPairs(bonosUsd.data ?? []), [bonosUsd.data])
  const movers = useMemo(() => stockMovers(stocks.data ?? [], 5), [stocks.data])

  const monetarioRateSeries = useMemo(() => {
    const keys = ['badlar', 'tamar', 'depositos30d'] as const
    return keys.map((key) => {
      const meta = BCRA_MONETARIA_VARS[key]
      const q = monetario.byKey[key]
      return {
        id: key,
        name: meta.shortLabel,
        type: 'line' as const,
        data: (q.data ?? []).slice(-180).map((p) => ({ date: p.fecha, value: p.valor })),
      }
    })
  }, [monetario.byKey])

  const badlarLast = monetario.byKey.badlar.data?.at(-1)
  const baseLast = monetario.byKey.baseMonetaria.data?.at(-1)

  const fxLoading = oficial.isLoading || blue.isLoading || mep.isLoading || ccl.isLoading
  const fxError = oficial.isError || blue.isError || mep.isError || ccl.isError
  const fxHasLive = Boolean(fxLiveAt)

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Economía</h1>
          <p className="text-muted-foreground text-xs">
            Inflación, FX, riesgo país, reservas, actividad, bonos y monetario.
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="flex flex-col gap-6">
        <DashboardSection
          title="Dólar"
          description="Precio de venta de cada tipo de dólar y cuánto se aleja del oficial."
          icon={Banknote}
          tone="fx"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={4}>
                <KpiSlot
                  label="Dólar oficial"
                  loading={oficial.isLoading}
                  error={oficial.isError}
                  value={lastOficial?.venta}
                  format="number"
                  sparkline={spark(
                    (oficial.data ?? []).map((p) => ({
                      date: p.fechaActualizacion ?? p.fecha,
                      value: p.venta,
                    })),
                  )}
                  footer={<FxLiveStamp point={lastOficial} />}
                  sources={[...DOLAR_PANEL_SOURCES]}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <KpiSlot
                  label="Dólar blue"
                  loading={blue.isLoading}
                  error={blue.isError}
                  value={lastBlue?.venta}
                  sparkline={spark(
                    (blue.data ?? []).map((p) => ({
                      date: p.fechaActualizacion ?? p.fecha,
                      value: p.venta,
                    })),
                  )}
                  footer={`Brecha ${brechaBlue == null ? '—' : `${formatNumber(brechaBlue)}%`}`}
                  sources={[...DOLAR_PANEL_SOURCES]}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <KpiSlot
                  label="MEP / CCL"
                  loading={mep.isLoading || ccl.isLoading}
                  error={mep.isError || ccl.isError}
                  value={lastMep?.venta}
                  footer={`CCL ${lastCcl ? formatNumber(lastCcl.venta) : '—'} · brecha ${brechaMep == null ? '—' : `${formatNumber(brechaMep)}%`}/${brechaCcl == null ? '—' : `${formatNumber(brechaCcl)}%`}`}
                  sources={[...DOLAR_PANEL_SOURCES]}
                />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={7}>
                <CotizacionesVsOficialPanel />
              </DashboardCell>
              <DashboardCell span={5}>
                <DashboardPanel
                  title="Cotizaciones USD"
                  description="Última compra / venta / var 1D"
                  loading={fxLoading}
                  error={fxError ? 'No se pudo cargar cotizaciones' : null}
                  empty={!fxLoading && !fxError && dollarQuotes.length === 0}
                  sources={[...DOLAR_PANEL_SOURCES]}
                  updatedAt={fxLiveAt ?? lastOficial?.fecha}
                  updatedAtLabel={fxHasLive ? 'act.' : undefined}
                  updatedAtPattern={fxHasLive ? 'dd/MM HH:mm' : undefined}
                >
                  <DashboardTable
                    data={dollarQuotes}
                    columns={quoteColumns}
                    initialSorting={[{ id: 'casa', desc: false }]}
                  />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={12}>
                <TipoDeCambioChartPanel />
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection
          title="Precios y actividad"
          description="Inflación del mes, la del último año y si la producción sube o baja."
          icon={TrendingUp}
          tone="activity"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={4}>
                <KpiSlot
                  label="Inflación mensual"
                  loading={inflacion.isLoading}
                  error={inflacion.isError}
                  value={lastInf?.valor}
                  format="number"
                  unit="%"
                  sparkline={spark(
                    (inflacion.data ?? []).map((p) => ({
                      date: p.fecha,
                      value: p.valor,
                    })),
                  )}
                  footer={lastInf ? formatDate(lastInf.fecha) : '—'}
                  sources={[
                    {
                      name: ECONOMIA_SOURCES.inflacion.agency,
                      url: ECONOMIA_SOURCES.inflacion.url,
                    },
                  ]}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <KpiSlot
                  label="Inflación YoY"
                  loading={inflacionYoY.isLoading}
                  error={inflacionYoY.isError}
                  value={lastYoY?.valor}
                  unit="%"
                  sparkline={spark(
                    (inflacionYoY.data ?? []).map((p) => ({
                      date: p.fecha,
                      value: p.valor,
                    })),
                  )}
                  footer={lastYoY ? formatDate(lastYoY.fecha) : '—'}
                  sources={[
                    {
                      name: ECONOMIA_SOURCES.inflacionInteranual.agency,
                      url: ECONOMIA_SOURCES.inflacionInteranual.url,
                    },
                  ]}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <KpiSlot
                  label="EMAE YoY (original)"
                  loading={emaeOriginal.isLoading}
                  error={emaeOriginal.isError}
                  value={lastEmaeYoy?.value}
                  unit="%"
                  sparkline={spark(
                    emaeYoy.map((p) => ({ date: p.date, value: p.value })),
                  )}
                  footer={`${lastEmaeYoy ? formatDate(lastEmaeYoy.date) : '—'}${lastEmae ? ` · niv. desest. ${formatNumber(lastEmae.value as number)}` : ''}`}
                  sources={[
                    {
                      name: ECONOMIA_SOURCES.emaeOriginal.agency,
                      url: ECONOMIA_SOURCES.emaeOriginal.url,
                    },
                  ]}
                />
              </DashboardCell>
            </DashboardRow>

            <DashboardRow>
              <DashboardCell span={6}>
                <InflacionChartPanel />
              </DashboardCell>
              <DashboardCell span={6}>
                <EmaeChartPanel />
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection
          title="Riesgo y reservas"
          description="Costo de prestarle al país y dólares que guarda el Banco Central."
          icon={Shield}
          tone="risk"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={6}>
                <KpiSlot
                  label="Riesgo país"
                  loading={riesgoActual.isLoading}
                  error={riesgoActual.isError}
                  value={riesgoActual.data?.valor}
                  change={riesgoActual.data?.variacionPorcentual}
                  changePoints={absoluteChangeFromPercent(
                    riesgoActual.data?.valor,
                    riesgoActual.data?.variacionPorcentual,
                  )}
                  changeInvert
                  changeAsPercent
                  changeAsRatio={false}
                  sparkline={spark(
                    (riesgo.data ?? []).map((p) => ({
                      date: p.fecha,
                      value: p.valor,
                    })),
                  )}
                  footer={
                    riesgoActual.data
                      ? formatDate(riesgoActual.data.fechaActualizacion)
                      : '—'
                  }
                  sources={[
                    {
                      name: ECONOMIA_SOURCES.riesgoPais.agency,
                      url: ECONOMIA_SOURCES.riesgoPais.url,
                    },
                  ]}
                />
              </DashboardCell>
              <DashboardCell span={6}>
                <KpiSlot
                  label="Reservas"
                  loading={reservas.isLoading}
                  error={reservas.isError}
                  value={lastReservas?.valor}
                  format="millionScale"
                  unit="USD"
                  sparkline={spark(
                    (reservas.data ?? []).map((p) => ({
                      date: p.fecha,
                      value: p.valor,
                    })),
                  )}
                  asOf={lastReservas?.fecha}
                  footer={lastReservas ? formatDate(lastReservas.fecha) : '—'}
                  sources={[
                    {
                      name: ECONOMIA_SOURCES.reservas.agency,
                      url: ECONOMIA_SOURCES.reservas.url,
                    },
                  ]}
                />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={6}>
                <RiesgoPaisChartPanel />
              </DashboardCell>
              <DashboardCell span={6}>
                <ReservasChartPanel />
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection
          title="Bonos"
          description="Deuda en dólares y bonos que ajustan por inflación."
          icon={BarChart3}
          tone="markets"
        >
          <DashboardGrid>
            <DashboardRow>
              <DashboardCell span={12}>
                <DashboardPanel
                  title="Bonos CER"
                  description="Precio ARS · TIR %"
                  loading={bonos.isLoading}
                  error={bonos.isError ? 'No se pudo cargar bonos CER' : null}
                  empty={
                    !bonos.isLoading &&
                    !bonos.isError &&
                    (bonos.data?.bonos.length ?? 0) === 0
                  }
                  sourceName={ECONOMIA_SOURCES.bonosCer.agency}
                  sourceUrl={ECONOMIA_SOURCES.bonosCer.url}
                  updatedAt={bonos.data?.fechaActualizacion}
                  actions={
                    <Link
                      to="/economia/bonos"
                      className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
                    >
                      Detalle
                    </Link>
                  }
                >
                  <DashboardTable
                    data={(bonos.data?.bonos ?? []).slice(0, 12)}
                    columns={bondColumns}
                    initialSorting={[{ id: 'fechaVencimiento', desc: false }]}
                  />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>

            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={4}>
                <KpiSlot
                  label="AL30D"
                  loading={bonosUsd.isLoading}
                  error={bonosUsd.isError}
                  value={al30d?.last}
                  change={al30d?.pctChange}
                  changeAsPercent
                  changeAsRatio={false}
                  footer="USD MEP · indicativo"
                  sources={[
                    {
                      name: ECONOMIA_SOURCES.bonosUsd.agency,
                      url: ECONOMIA_SOURCES.bonosUsd.url,
                    },
                  ]}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <KpiSlot
                  label="GD30D"
                  loading={bonosUsd.isLoading}
                  error={bonosUsd.isError}
                  value={gd30d?.last}
                  change={gd30d?.pctChange}
                  changeAsPercent
                  changeAsRatio={false}
                  footer="USD MEP · indicativo"
                  sources={[
                    {
                      name: ECONOMIA_SOURCES.bonosUsd.agency,
                      url: ECONOMIA_SOURCES.bonosUsd.url,
                    },
                  ]}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <KpiSlot
                  label="Spread GD30−AL30"
                  loading={bonosUsd.isLoading}
                  error={bonosUsd.isError}
                  value={
                    usdPairs.find((p) => p.maturityYear === 2030)?.spreadPct ?? undefined
                  }
                  unit="%"
                  footer="Solo precio · sin TIR"
                  sources={[
                    {
                      name: ECONOMIA_SOURCES.bonosUsd.agency,
                      url: ECONOMIA_SOURCES.bonosUsd.url,
                    },
                  ]}
                />
              </DashboardCell>
            </DashboardRow>

            <DashboardRow>
              <DashboardCell span={12}>
                <DashboardPanel
                  title="Bonos USD"
                  description="Bonares + Globales · serie D (USD MEP) · Data912 · indicativo · solo precio"
                  loading={bonosUsd.isLoading}
                  error={bonosUsd.isError ? 'No se pudo cargar bonos USD' : null}
                  empty={
                    !bonosUsd.isLoading &&
                    !bonosUsd.isError &&
                    (bonosUsd.data?.length ?? 0) === 0
                  }
                  sourceName={ECONOMIA_SOURCES.bonosUsd.agency}
                  sourceUrl={ECONOMIA_SOURCES.bonosUsd.url}
                  actions={
                    <Link
                      to="/economia/bonos-usd"
                      className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
                    >
                      Detalle
                    </Link>
                  }
                >
                  <DashboardTable
                    data={(bonosUsd.data ?? []).slice(0, 12)}
                    columns={usdBondColumns}
                  />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection
          title="Monetario y tasas"
          description="Cuánto pagan los depósitos bancarios hoy y cómo vino esa tasa."
          icon={Percent}
          tone="savings"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={4}>
                <KpiSlot
                  label="BADLAR"
                  loading={monetario.byKey.badlar.isLoading}
                  error={monetario.byKey.badlar.isError}
                  value={badlarLast?.valor}
                  unit="% TNA"
                  sparkline={spark(
                    (monetario.byKey.badlar.data ?? []).map((p) => ({
                      date: p.fecha,
                      value: p.valor,
                    })),
                  )}
                  footer={badlarLast ? formatDate(badlarLast.fecha) : '—'}
                  sources={[
                    {
                      name: ECONOMIA_SOURCES.monetario.agency,
                      url: ECONOMIA_ENDPOINTS.bcraMonetaria(
                        BCRA_MONETARIA_VARS.badlar.id,
                      ),
                    },
                  ]}
                />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={5}>
                <TasasReferenciaPanel />
              </DashboardCell>
              <DashboardCell span={7}>
                <DashboardPanel
                  title="Monetario y tasas"
                  description={`Base ${baseLast ? formatMillionScale(baseLast.valor) : '—'} ARS · tasas % TNA`}
                  loading={monetario.isLoading}
                  error={monetario.isError ? 'No se pudo cargar monetario BCRA' : null}
                  empty={
                    !monetario.isLoading &&
                    !monetario.isError &&
                    monetarioRateSeries.every((s) => s.data.length === 0)
                  }
                  sourceName={ECONOMIA_SOURCES.monetario.agency}
                  sourceUrl={ECONOMIA_SOURCES.monetario.url}
                  updatedAt={badlarLast?.fecha}
                  actions={
                    <Link
                      to="/economia/monetario"
                      className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
                    >
                      Detalle
                    </Link>
                  }
                >
                  <TimeSeriesChart series={monetarioRateSeries} height={220} />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection
          title="Mercado"
          description="Acciones del Merval que más subieron y más cayeron."
          icon={Activity}
          tone="public"
        >
          <DashboardGrid>
            <DashboardRow>
              <DashboardCell span={6}>
                <DashboardPanel
                  title="Mercado · gainers"
                  description="Top Δ% S&P Merval (ARS) · Data912 · indicativo"
                  loading={stocks.isLoading}
                  error={stocks.isError ? 'No se pudo cargar acciones' : null}
                  empty={
                    !stocks.isLoading && !stocks.isError && movers.gainers.length === 0
                  }
                  sourceName={ECONOMIA_SOURCES.argStocks.agency}
                  sourceUrl={ECONOMIA_SOURCES.argStocks.url}
                >
                  <DashboardTable
                    data={movers.gainers}
                    columns={stockColumns}
                    initialSorting={[{ id: 'pct_change', desc: true }]}
                  />
                </DashboardPanel>
              </DashboardCell>
              <DashboardCell span={6}>
                <DashboardPanel
                  title="Mercado · losers"
                  description="Top caídas % · Data912 · indicativo"
                  loading={stocks.isLoading}
                  error={stocks.isError ? 'No se pudo cargar acciones' : null}
                  empty={
                    !stocks.isLoading && !stocks.isError && movers.losers.length === 0
                  }
                  sourceName={ECONOMIA_SOURCES.argStocks.agency}
                  sourceUrl={ECONOMIA_SOURCES.argStocks.url}
                >
                  <DashboardTable
                    data={movers.losers}
                    columns={stockColumns}
                    initialSorting={[{ id: 'pct_change', desc: false }]}
                  />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>
      </div>
    </div>
  )
}
