import { absoluteChangeFromPercent } from '@/lib/change'
import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import {
  Banknote,
  BarChart3,
  Landmark,
  Map,
  PiggyBank,
  Shield,
  TrendingUp,
  Users,
} from 'lucide-react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { CotizacionesVsOficialPanel } from '@/features/economia/components/CotizacionesVsOficialPanel'
import { AlVsGdPanel } from '@/features/economia/components/AlVsGdPanel'
import { TasaRealHoyPanel } from '@/features/economia/components/TasaRealHoyPanel'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ChangeCell, DashboardTable } from '@/components/tables/DashboardTable'
import { DetailLink } from '@/features/overview/components/DetailLink'
import { KpiSlot } from '@/features/overview/components/KpiSlot'
import {
  emaeYoySeries,
  formatArtDateTime,
  lastChange,
  lastEmaePoint,
  newestTimestamp,
  spark,
} from '@/features/overview/lib/overview-stats'
import { filterByRange } from '@/features/economia/lib/range'
import { ParliamentChart } from '@/features/gobierno/components/ParliamentChart'
import { VotesTable } from '@/features/gobierno/components/VotesTable'
import { kpiFromBundle, sparkline } from '@/features/sociedad/lib/display'
import {
  useArgBonds,
  useComparaDolarProviders,
  useDolarCasa,
  useEmae,
  useEmaeOriginal,
  useInflacionInteranual,
  useInflacionMensual,
  useLetras,
  useCuentasRemuneradasArs,
  usePlazoFijo,
  useReservas,
  useRiesgoPais,
  useRiesgoPaisActual,
} from '@/hooks/economia'
import {
  useDiputadosBloques,
  useResultadoFiscal,
  useSenadoBloques,
  useVotacionesAnio,
} from '@/hooks/gobierno'
import { useDesempleo, usePoblacion, usePobreza, useSalarioReal } from '@/hooks/sociedad'
import { useProvinciasRanking } from '@/hooks/territorio'
import { formatCompact, formatDate, formatMillionScale, formatNumber } from '@/lib/format'
import {
  AHORRO_SOURCES,
  bestCuentaRemuneradaArs,
  bestPlazoFijo,
  cuentaKpiFooter,
  toCuentaRemuneradaArsRows,
  toPlazoFijoRows,
} from '@/services/ahorro'
import {
  bestAsk,
  COMPARADOLAR_ENDPOINTS,
  COMPARADOLAR_SOURCE,
  providerLabel,
} from '@/services/comparadolar'
import {
  bestLecapByTem,
  bonosUsdPairs,
  computeBrecha,
  DOLAR_PANEL_SOURCES,
  dolarLiveTimestamp,
  dolarVar1dPct,
  ECONOMIA_ENDPOINTS,
  ECONOMIA_SOURCES,
  findBonoUsd,
  lastDolar,
  lastFechaValor,
  latestDolarQuotes,
} from '@/services/economia'
import type { BonoUsdRow, ChartRange, DolarQuoteRow } from '@/types/economia'
import { INFLATION_RANGES } from '@/types/economia'
import type { ProvinciaRankingRow } from '@/types/territorio'

const FX_TABS: { id: ChartRange; label: string }[] = [
  { id: '1M', label: '1M' },
  { id: '6M', label: '6M' },
  { id: '1A', label: '1A' },
  { id: '5A', label: '5A' },
]

const FX_CASAS = ['oficial', 'blue', 'bolsa', 'contadoconliqui'] as const

export function OverviewPage() {
  const [fxRange, setFxRange] = useState<ChartRange>('1A')
  const [inflationRange, setInflationRange] = useState<ChartRange>('5A')
  const year = new Date().getFullYear()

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
  const bonosUsd = useArgBonds()
  const letras = useLetras()
  const plazoFijo = usePlazoFijo()
  const cuentasArs = useCuentasRemuneradasArs()
  const comparaUsd = useComparaDolarProviders('usd')

  const dipBloques = useDiputadosBloques()
  const senBloques = useSenadoBloques()
  const votosSenado = useVotacionesAnio(year, ['senado'])
  const fiscal = useResultadoFiscal()

  const desempleo = useDesempleo()
  const pobreza = usePobreza('personas')
  const salarioReal = useSalarioReal()
  const poblacion = usePoblacion('anual')
  const provincias = useProvinciasRanking()

  const lastInf = lastFechaValor(inflacion.data ?? [])
  const lastYoY = lastFechaValor(inflacionYoY.data ?? [])
  const lastOficial = lastDolar(oficial.data ?? [])
  const lastBlue = lastDolar(blue.data ?? [])
  const lastMep = lastDolar(mep.data ?? [])
  const lastCcl = lastDolar(ccl.data ?? [])
  const lastReservas = reservas.data?.[reservas.data.length - 1]
  const emaeYoy = emaeYoySeries(emaeOriginal.data ?? [])
  const lastEmaeYoy = emaeYoy[emaeYoy.length - 1] ?? null
  const lastEmaeIdx = lastEmaePoint(emae.data ?? [])
  const fxLiveAt = dolarLiveTimestamp(lastOficial, lastBlue, lastMep, lastCcl)

  const brechaBlue = computeBrecha(lastBlue?.venta ?? NaN, lastOficial?.venta ?? NaN)
  const brechaCcl = computeBrecha(lastCcl?.venta ?? NaN, lastOficial?.venta ?? NaN)

  const desKpi = kpiFromBundle(desempleo.data)
  const pobKpi = kpiFromBundle(pobreza.data)
  const realKpi = kpiFromBundle(salarioReal.data)
  const popKpi = kpiFromBundle(poblacion.data)

  const lastUpdated = newestTimestamp([
    riesgoActual.data?.fechaActualizacion,
    fxLiveAt,
    lastOficial?.fecha,
    lastBlue?.fecha,
    lastMep?.fecha,
    lastCcl?.fecha,
    lastInf?.fecha,
    lastYoY?.fecha,
    lastReservas?.fecha,
    lastEmaeYoy?.date,
    lastEmaeIdx?.date,
    votosSenado.updatedAt,
    fiscal.data?.updatedAt,
    desKpi.date,
    pobKpi.date,
    realKpi.date,
    popKpi.date,
    provincias.data?.[0]?.poblacionFecha,
  ])

  const dollarQuotes = useMemo(() => {
    const merged = [
      ...(oficial.data ?? []),
      ...(blue.data ?? []),
      ...(mep.data ?? []),
      ...(ccl.data ?? []),
    ]
    return latestDolarQuotes(merged).filter((r) =>
      (FX_CASAS as readonly string[]).includes(r.casa),
    )
  }, [oficial.data, blue.data, mep.data, ccl.data])

  const inflationSeries = useMemo(() => {
    const mensual = filterByRange(inflacion.data ?? [], inflationRange).map((p) => ({
      date: p.fecha,
      value: p.valor,
    }))
    const yoy = filterByRange(inflacionYoY.data ?? [], inflationRange).map((p) => ({
      date: p.fecha,
      value: p.valor,
    }))
    return [
      { id: 'mensual', name: 'Mensual %', type: 'bar' as const, data: mensual },
      { id: 'yoy', name: 'Interanual %', type: 'line' as const, data: yoy },
    ]
  }, [inflacion.data, inflacionYoY.data, inflationRange])

  const fxSeries = useMemo(() => {
    const mapCasa = (
      id: string,
      name: string,
      rows: { fecha: string; venta: number }[] | undefined,
    ) => ({
      id,
      name,
      type: 'line' as const,
      data: filterByRange(rows ?? [], fxRange).map((p) => ({
        date: p.fecha,
        value: p.venta,
      })),
    })
    return [
      mapCasa('oficial', 'Oficial', oficial.data),
      mapCasa('blue', 'Blue', blue.data),
      mapCasa('mep', 'MEP', mep.data),
      mapCasa('ccl', 'CCL', ccl.data),
    ]
  }, [oficial.data, blue.data, mep.data, ccl.data, fxRange])

  const riesgoSeries = useMemo(
    () => [
      {
        id: 'riesgo',
        name: 'Riesgo país',
        type: 'area' as const,
        data: (riesgo.data ?? []).map((p) => ({ date: p.fecha, value: p.valor })),
      },
    ],
    [riesgo.data],
  )

  const reservasSeries = useMemo(
    () => [
      {
        id: 'reservas',
        name: 'Reservas (USD)',
        type: 'area' as const,
        data: (reservas.data ?? []).map((p) => ({ date: p.fecha, value: p.valor })),
      },
    ],
    [reservas.data],
  )

  const emaeSeries = useMemo(
    () => [
      {
        id: 'emae',
        name: 'EMAE desest.',
        type: 'line' as const,
        data: (emae.data ?? [])
          .filter((p) => p.value != null)
          .map((p) => ({ date: p.date, value: p.value as number })),
      },
    ],
    [emae.data],
  )

  const fiscalSeries = useMemo(() => {
    if (!fiscal.data) return []
    return [
      {
        id: 'primario',
        name: 'Resultado primario',
        type: 'bar' as const,
        data: fiscal.data.primario.points.slice(-24),
      },
      {
        id: 'rolling',
        name: 'Primario 12m',
        type: 'line' as const,
        data: fiscal.data.rollingPrimario12m.slice(-24),
      },
    ]
  }, [fiscal.data])

  const al30d = findBonoUsd(bonosUsd.data ?? [], 'AL30D')
  const gd30d = findBonoUsd(bonosUsd.data ?? [], 'GD30D')
  const usdSpread30 = bonosUsdPairs(bonosUsd.data ?? []).find(
    (p) => p.maturityYear === 2030,
  )
  const bestLecap = useMemo(
    () => bestLecapByTem(letras.data?.letras ?? []),
    [letras.data],
  )

  const bestPf = useMemo(
    () => bestPlazoFijo(toPlazoFijoRows(plazoFijo.data ?? [])),
    [plazoFijo.data],
  )
  const bestCuenta = useMemo(
    () => bestCuentaRemuneradaArs(toCuentaRemuneradaArsRows(cuentasArs.data ?? [])),
    [cuentasArs.data],
  )
  const bestDolarVenta = useMemo(() => bestAsk(comparaUsd.data ?? []), [comparaUsd.data])
  const bestPfTna = bestPf?.tnaClientes ?? bestPf?.tnaBest ?? null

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

  const oficialVenta = lastOficial?.venta ?? null
  const quoteColumns: ColumnDef<DolarQuoteRow>[] = [
    {
      accessorKey: 'casa',
      header: 'Casa',
      cell: ({ getValue }) => {
        const casa = getValue<string>()
        const label = casa === 'bolsa' ? 'MEP' : casa === 'contadoconliqui' ? 'CCL' : casa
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
      header: 'Δ1D',
      meta: { align: 'right', numeric: true },
      cell: ({ getValue }) => {
        const v = getValue<number | null>()
        return v == null ? '—' : <ChangeCell value={v} asPercent asRatio={false} />
      },
    },
    {
      id: 'brecha',
      header: 'Brecha',
      meta: { align: 'right', numeric: true },
      cell: ({ row }) => {
        if (row.original.casa === 'oficial' || oficialVenta == null) return '—'
        const b = computeBrecha(row.original.venta, oficialVenta)
        return b == null ? '—' : `${formatNumber(b)}%`
      },
    },
  ]

  const provinciaColumns = useMemo<ColumnDef<ProvinciaRankingRow>[]>(
    () => [
      {
        id: 'rank',
        header: '#',
        cell: ({ row }) => row.index + 1,
        meta: { align: 'right', numeric: true },
      },
      { accessorKey: 'nombre', header: 'Provincia' },
      {
        accessorKey: 'poblacion',
        header: 'Población',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v, { maximumFractionDigits: 0 })
        },
      },
      {
        accessorKey: 'share',
        header: 'Share',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : `${formatNumber(v * 100)}%`
        },
      },
    ],
    [],
  )

  const fxLoading = oficial.isLoading || blue.isLoading || mep.isLoading || ccl.isLoading
  const fxError = oficial.isError || blue.isError || mep.isError || ccl.isError
  const fxEmpty = !fxLoading && !fxError && fxSeries.every((s) => s.data.length === 0)

  const votosData = (votosSenado.data ?? []).slice(0, 8)
  const topProvincias = (provincias.data ?? []).slice(0, 10)

  const infVals = (inflacion.data ?? []).map((p) => p.valor)
  const yoyVals = (inflacionYoY.data ?? []).map((p) => p.valor)
  const reservasVals = (reservas.data ?? []).map((p) => p.valor)
  const emaeYoyVals = emaeYoy.map((p) => p.value)

  const infSpark = (inflacion.data ?? []).map((p) => ({
    date: p.fecha,
    value: p.valor,
  }))
  const yoySpark = (inflacionYoY.data ?? []).map((p) => ({
    date: p.fecha,
    value: p.valor,
  }))
  const oficialSpark = (oficial.data ?? []).map((p) => ({
    date: p.fechaActualizacion ?? p.fecha,
    value: p.venta,
  }))
  const blueSpark = (blue.data ?? []).map((p) => ({
    date: p.fechaActualizacion ?? p.fecha,
    value: p.venta,
  }))
  const mepSpark = (mep.data ?? []).map((p) => ({
    date: p.fechaActualizacion ?? p.fecha,
    value: p.venta,
  }))
  const cclSpark = (ccl.data ?? []).map((p) => ({
    date: p.fechaActualizacion ?? p.fecha,
    value: p.venta,
  }))
  const riesgoSpark = (riesgo.data ?? []).map((p) => ({
    date: p.fecha,
    value: p.valor,
  }))
  const reservasSpark = (reservas.data ?? []).map((p) => ({
    date: p.fecha,
    value: p.valor,
  }))
  const emaeYoySpark = emaeYoy.map((p) => ({
    date: p.date,
    value: p.value,
  }))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Overview</h1>
          <p className="text-muted-foreground text-xs">
            Dashboard de datos públicos de Argentina — economía, gobierno, sociedad y
            territorio.
          </p>
        </div>
        <p className="text-muted-foreground font-mono text-[10px] tracking-wide uppercase">
          Última actualización ·{' '}
          {lastUpdated ? `${formatArtDateTime(lastUpdated)} ART` : '—'}
        </p>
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
              <DashboardCell span={3}>
                <KpiSlot
                  label="Dólar oficial"
                  loading={oficial.isLoading}
                  error={oficial.isError}
                  value={lastOficial?.venta}
                  change={dolarVar1dPct(oficial.data ?? []) ?? undefined}
                  changeAsPercent
                  changeAsRatio={false}
                  sparkline={spark(oficialSpark)}
                  footer={
                    fxLiveAt
                      ? formatArtDateTime(fxLiveAt)
                      : lastOficial
                        ? formatDate(lastOficial.fecha)
                        : '—'
                  }
                  sources={[...DOLAR_PANEL_SOURCES]}
                />
              </DashboardCell>
              <DashboardCell span={3}>
                <KpiSlot
                  label="Dólar blue"
                  loading={blue.isLoading}
                  error={blue.isError}
                  value={lastBlue?.venta}
                  change={dolarVar1dPct(blue.data ?? []) ?? undefined}
                  changeAsPercent
                  changeAsRatio={false}
                  sparkline={spark(blueSpark)}
                  footer={`Brecha ${brechaBlue == null ? '—' : `${formatNumber(brechaBlue)}%`}`}
                  sources={[...DOLAR_PANEL_SOURCES]}
                />
              </DashboardCell>
              <DashboardCell span={3}>
                <KpiSlot
                  label="MEP"
                  loading={mep.isLoading}
                  error={mep.isError}
                  value={lastMep?.venta}
                  change={dolarVar1dPct(mep.data ?? []) ?? undefined}
                  changeAsPercent
                  changeAsRatio={false}
                  sparkline={spark(mepSpark)}
                  footer={
                    fxLiveAt
                      ? formatArtDateTime(fxLiveAt)
                      : lastMep
                        ? formatDate(lastMep.fecha)
                        : '—'
                  }
                  sources={[...DOLAR_PANEL_SOURCES]}
                />
              </DashboardCell>
              <DashboardCell span={3}>
                <KpiSlot
                  label="CCL / brecha"
                  loading={ccl.isLoading}
                  error={ccl.isError}
                  value={lastCcl?.venta}
                  change={dolarVar1dPct(ccl.data ?? []) ?? undefined}
                  changeAsPercent
                  changeAsRatio={false}
                  sparkline={spark(cclSpark)}
                  footer={`Brecha ${brechaCcl == null ? '—' : `${formatNumber(brechaCcl)}%`}`}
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
                  description="Casa · compra · venta · Δ1D · brecha vs oficial"
                  loading={fxLoading}
                  error={fxError ? 'No se pudo cargar cotizaciones' : null}
                  empty={!fxLoading && !fxError && dollarQuotes.length === 0}
                  sources={[...DOLAR_PANEL_SOURCES]}
                  updatedAt={fxLiveAt ?? lastOficial?.fecha}
                  updatedAtLabel={fxLiveAt ? 'act.' : undefined}
                  updatedAtPattern={fxLiveAt ? 'dd/MM HH:mm' : undefined}
                  actions={<DetailLink to="/economia/tipo-de-cambio" />}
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
                <DashboardPanel
                  title="Tipo de cambio"
                  description="Oficial · Blue · MEP · CCL (venta)"
                  tabs={FX_TABS}
                  activeTab={fxRange}
                  onTabChange={(id) => setFxRange(id as ChartRange)}
                  loading={fxLoading}
                  error={fxError ? 'No se pudo cargar cotizaciones' : null}
                  empty={fxEmpty}
                  sources={[...DOLAR_PANEL_SOURCES]}
                  updatedAt={fxLiveAt ?? lastOficial?.fecha}
                  updatedAtLabel={fxLiveAt ? 'act.' : undefined}
                  updatedAtPattern={fxLiveAt ? 'dd/MM HH:mm' : undefined}
                  actions={<DetailLink to="/economia/tipo-de-cambio" />}
                >
                  <TimeSeriesChart series={fxSeries} height={240} />
                </DashboardPanel>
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
                  unit="%"
                  change={lastChange(infVals, 'delta')}
                  changeAsPercent={false}
                  sparkline={spark(infSpark)}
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
                  change={lastChange(yoyVals, 'delta')}
                  changeAsPercent={false}
                  sparkline={spark(yoySpark)}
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
                  change={lastChange(emaeYoyVals, 'delta')}
                  changeAsPercent={false}
                  sparkline={spark(emaeYoySpark)}
                  footer={lastEmaeYoy ? formatDate(lastEmaeYoy.date) : '—'}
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
              <DashboardCell span={7}>
                <DashboardPanel
                  title="Inflación"
                  description="IPC mensual (barras) + interanual (línea)"
                  tabs={INFLATION_RANGES}
                  activeTab={inflationRange}
                  onTabChange={(id) => setInflationRange(id as ChartRange)}
                  loading={inflacion.isLoading || inflacionYoY.isLoading}
                  error={
                    inflacion.isError || inflacionYoY.isError
                      ? 'No se pudo cargar inflación'
                      : null
                  }
                  empty={
                    !inflacion.isLoading &&
                    !inflacionYoY.isLoading &&
                    !inflacion.isError &&
                    !inflacionYoY.isError &&
                    inflationSeries.every((s) => s.data.length === 0)
                  }
                  sourceName="ArgentinaDatos"
                  sourceUrl={ECONOMIA_ENDPOINTS.inflacion}
                  updatedAt={lastInf?.fecha}
                  actions={<DetailLink to="/economia/inflacion" />}
                >
                  <TimeSeriesChart series={inflationSeries} height={240} />
                </DashboardPanel>
              </DashboardCell>
              <DashboardCell span={5}>
                <DashboardPanel
                  title="EMAE"
                  description="Nivel desestacionalizado · base 2004"
                  loading={emae.isLoading}
                  error={emae.isError ? 'No se pudo cargar EMAE' : null}
                  empty={
                    !emae.isLoading && !emae.isError && emaeSeries[0]!.data.length === 0
                  }
                  sourceName="datos.gob.ar"
                  sourceUrl={ECONOMIA_ENDPOINTS.emae}
                  updatedAt={lastEmaeIdx?.date}
                  actions={<DetailLink to="/economia/actividad-economica" />}
                >
                  <TimeSeriesChart series={emaeSeries} height={180} showLegend={false} />
                </DashboardPanel>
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
                  sparkline={spark(riesgoSpark)}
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
                  label="Reservas BCRA"
                  loading={reservas.isLoading}
                  error={reservas.isError}
                  value={lastReservas?.valor}
                  format="millionScale"
                  unit="USD"
                  change={lastChange(reservasVals)}
                  changeAsPercent
                  changeAsRatio={false}
                  sparkline={spark(reservasSpark)}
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
                <DashboardPanel
                  title="Riesgo país"
                  panelKey="riesgo-pais-chart"
                  description="Histórico (bps)"
                  loading={riesgo.isLoading}
                  error={riesgo.isError ? 'No se pudo cargar riesgo país' : null}
                  empty={
                    !riesgo.isLoading &&
                    !riesgo.isError &&
                    (riesgo.data?.length ?? 0) === 0
                  }
                  sourceName="ArgentinaDatos"
                  sourceUrl={ECONOMIA_ENDPOINTS.riesgoPais}
                  updatedAt={
                    riesgoActual.data?.fechaActualizacion ??
                    lastFechaValor(riesgo.data ?? [])?.fecha
                  }
                  actions={<DetailLink to="/economia/riesgo-pais" />}
                >
                  <TimeSeriesChart
                    series={riesgoSeries}
                    height={180}
                    showLegend={false}
                  />
                </DashboardPanel>
              </DashboardCell>
              <DashboardCell span={6}>
                <DashboardPanel
                  title="Reservas"
                  description="BCRA variable 1 · millones de USD"
                  loading={reservas.isLoading}
                  error={reservas.isError ? 'No se pudo cargar reservas' : null}
                  empty={
                    !reservas.isLoading &&
                    !reservas.isError &&
                    (reservas.data?.length ?? 0) === 0
                  }
                  sourceName="BCRA"
                  sourceUrl={ECONOMIA_ENDPOINTS.reservas}
                  updatedAt={lastReservas?.fecha}
                  actions={<DetailLink to="/economia/reservas" />}
                >
                  <TimeSeriesChart
                    series={reservasSeries}
                    height={180}
                    showLegend={false}
                    formatValue={formatMillionScale}
                  />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>
        <DashboardSection
          title="Ahorro"
          description="Dónde conviene poner los pesos hoy: plazo fijo, cuenta remunerada o el dólar más barato."
          icon={PiggyBank}
          tone="savings"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={4}>
                <KpiSlot
                  label="Mejor plazo fijo"
                  loading={plazoFijo.isLoading}
                  error={plazoFijo.isError}
                  value={bestPfTna ?? undefined}
                  unit="% TNA"
                  footer={bestPf?.entidad ?? '—'}
                  footerTitle={bestPf?.entidad}
                  sources={[
                    {
                      name: AHORRO_SOURCES.plazoFijo.agency,
                      url: AHORRO_SOURCES.plazoFijo.url,
                    },
                  ]}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <KpiSlot
                  label="Mejor cuenta / billetera"
                  panelKey="mejor-billetera-ars"
                  loading={cuentasArs.isLoading}
                  error={cuentasArs.isError}
                  value={bestCuenta?.tnaPercent}
                  unit="% TNA"
                  footer={cuentaKpiFooter(bestCuenta)}
                  footerTitle={
                    bestCuenta
                      ? [cuentaKpiFooter(bestCuenta), bestCuenta.condicionesCorto]
                          .filter(Boolean)
                          .join(' · ')
                      : undefined
                  }
                  sources={[
                    {
                      name: AHORRO_SOURCES.cuentasArs.agency,
                      url: AHORRO_SOURCES.cuentasArs.url,
                    },
                  ]}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <KpiSlot
                  label="Mejor dólar (venta)"
                  loading={comparaUsd.isLoading}
                  error={comparaUsd.isError}
                  value={bestDolarVenta?.ask ?? undefined}
                  footer={bestDolarVenta ? providerLabel(bestDolarVenta) : '—'}
                  footerTitle={bestDolarVenta ? providerLabel(bestDolarVenta) : undefined}
                  sources={[
                    {
                      name: COMPARADOLAR_SOURCE.agency,
                      url: COMPARADOLAR_ENDPOINTS.asset('usd'),
                    },
                  ]}
                />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={12}>
                <TasaRealHoyPanel />
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>
        <DashboardSection
          title="Bonos"
          description="Precios de la deuda en dólares y la letra de corto plazo con mayor tasa."
          icon={BarChart3}
          tone="markets"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={3}>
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
              <DashboardCell span={3}>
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
              <DashboardCell span={3}>
                <KpiSlot
                  label="Spread GD30−AL30"
                  loading={bonosUsd.isLoading}
                  error={bonosUsd.isError}
                  value={usdSpread30?.spreadPct ?? undefined}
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
              <DashboardCell span={3}>
                <KpiSlot
                  label="Mejor LECAP (TEM)"
                  loading={letras.isLoading}
                  error={letras.isError}
                  value={bestLecap?.temPorcentaje}
                  unit="%"
                  footer={bestLecap?.ticker ?? '—'}
                  footerTitle={bestLecap?.ticker}
                  sources={[
                    {
                      name: ECONOMIA_SOURCES.letras.agency,
                      url: ECONOMIA_SOURCES.letras.url,
                    },
                  ]}
                />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={12}>
                <DashboardPanel
                  title="Bonos USD"
                  panelKey="bonos-usd-tabla"
                  description="Soberanos hard-currency · serie D (USD MEP) · Data912 · indicativo · solo precio (sin TIR)"
                  loading={bonosUsd.isLoading}
                  error={bonosUsd.isError ? 'No se pudo cargar bonos USD' : null}
                  empty={
                    !bonosUsd.isLoading &&
                    !bonosUsd.isError &&
                    (bonosUsd.data?.length ?? 0) === 0
                  }
                  sourceName={ECONOMIA_SOURCES.bonosUsd.agency}
                  sourceUrl={ECONOMIA_SOURCES.bonosUsd.url}
                  actions={<DetailLink to="/economia/bonos-usd" />}
                >
                  <DashboardTable
                    data={(bonosUsd.data ?? []).slice(0, 11)}
                    columns={usdBondColumns}
                  />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={12}>
                <AlVsGdPanel />
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>
        <DashboardSection
          title="Gobierno"
          description="Cómo está repartido el Congreso, qué se votó y cómo cierran las cuentas públicas."
          icon={Landmark}
          tone="public"
        >
          <DashboardGrid>
            <DashboardRow>
              <DashboardCell span={4}>
                <DashboardPanel
                  title="Diputados"
                  description="Composición por bloque"
                  loading={dipBloques.isLoading}
                  error={dipBloques.isError ? 'No se pudo cargar diputados' : null}
                  empty={
                    !dipBloques.isLoading &&
                    !dipBloques.isError &&
                    !dipBloques.data?.bloques.length
                  }
                  sourceName="ArgentinaDatos"
                  sourceUrl={dipBloques.data?.source.url}
                  updatedAt={dipBloques.data?.updatedAt}
                  actions={<DetailLink to="/gobierno/diputados" />}
                >
                  {dipBloques.data ? (
                    <ParliamentChart bloques={dipBloques.data.bloques} height={190} />
                  ) : null}
                </DashboardPanel>
              </DashboardCell>
              <DashboardCell span={4}>
                <DashboardPanel
                  title="Senado"
                  description="Composición por bloque"
                  loading={senBloques.isLoading}
                  error={senBloques.isError ? 'No se pudo cargar senado' : null}
                  empty={
                    !senBloques.isLoading &&
                    !senBloques.isError &&
                    !senBloques.data?.bloques.length
                  }
                  sourceName="ArgentinaDatos"
                  sourceUrl={senBloques.data?.source.url}
                  updatedAt={senBloques.data?.updatedAt}
                  actions={<DetailLink to="/gobierno/senadores" />}
                >
                  {senBloques.data ? (
                    <ParliamentChart bloques={senBloques.data.bloques} height={190} />
                  ) : null}
                </DashboardPanel>
              </DashboardCell>
              <DashboardCell span={4}>
                <DashboardPanel
                  title="Resultado fiscal"
                  description={fiscal.data?.label ?? 'IMIG · base caja'}
                  loading={fiscal.isLoading}
                  error={fiscal.isError ? 'No se pudo cargar series fiscales' : null}
                  empty={
                    !fiscal.isLoading &&
                    !fiscal.isError &&
                    (fiscal.data?.primario.points.length ?? 0) === 0
                  }
                  sourceName="datos.gob.ar"
                  sourceUrl={fiscal.data?.source.url}
                  updatedAt={fiscal.data?.updatedAt}
                  actions={<DetailLink to="/gobierno/presupuesto" />}
                >
                  {fiscal.data ? (
                    <div className="space-y-1">
                      <div className="text-muted-foreground flex justify-between font-mono text-[10px]">
                        <span>
                          Primario:{' '}
                          {fiscal.data.lastPrimario
                            ? formatCompact(fiscal.data.lastPrimario.value)
                            : '—'}{' '}
                          M$
                        </span>
                        <span>
                          Fin.:{' '}
                          {fiscal.data.lastFinanciero
                            ? formatCompact(fiscal.data.lastFinanciero.value)
                            : '—'}{' '}
                          M$
                        </span>
                      </div>
                      <TimeSeriesChart series={fiscalSeries} height={160} />
                    </div>
                  ) : null}
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={12}>
                <DashboardPanel
                  title="Últimas votaciones"
                  description={`Senado · ${year}`}
                  loading={votosSenado.isLoading}
                  error={votosSenado.isError ? votosSenado.error : null}
                  empty={
                    !votosSenado.isLoading &&
                    !votosSenado.isError &&
                    votosData.length === 0
                  }
                  emptyMessage={`Sin actas del Senado publicadas para ${year}`}
                  sourceName="ArgentinaDatos"
                  sourceUrl="https://api.argentinadatos.com/v1/senado/actas"
                  updatedAt={votosSenado.updatedAt}
                  contentClassName="min-h-0 overflow-auto"
                  actions={<DetailLink to="/gobierno/votaciones" />}
                >
                  <VotesTable data={votosData} compact pageSize={8} />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>
        <DashboardSection
          title="Sociedad"
          description="Trabajo, pobreza, salarios y cantidad de habitantes."
          icon={Users}
          tone="social"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={3}>
                <KpiSlot
                  label="Desempleo"
                  loading={desempleo.isLoading}
                  error={desempleo.isError}
                  value={desKpi.value ?? undefined}
                  unit="%"
                  change={desKpi.change}
                  changeAsPercent={false}
                  sparkline={sparkline(desempleo.data)}
                  footer={desKpi.date ? formatDate(desKpi.date) : '—'}
                  sources={[
                    {
                      name: 'datos.gob.ar',
                      url: desempleo.data?.meta.apiUrl,
                    },
                  ]}
                />
              </DashboardCell>
              <DashboardCell span={3}>
                <KpiSlot
                  label="Pobreza"
                  loading={pobreza.isLoading}
                  error={pobreza.isError}
                  value={pobKpi.value ?? undefined}
                  unit="%"
                  change={pobKpi.change}
                  changeAsPercent={false}
                  sparkline={sparkline(pobreza.data)}
                  footer={pobKpi.date ? formatDate(pobKpi.date) : '—'}
                  sources={[
                    {
                      name: 'datos.gob.ar',
                      url: pobreza.data?.meta.apiUrl,
                    },
                  ]}
                />
              </DashboardCell>
              <DashboardCell span={3}>
                <KpiSlot
                  label="Salario real"
                  loading={salarioReal.isLoading}
                  error={salarioReal.isError}
                  value={realKpi.value ?? undefined}
                  unit="idx"
                  change={realKpi.changePct}
                  changeAsPercent
                  changeAsRatio={false}
                  sparkline={sparkline(salarioReal.data)}
                  footer={realKpi.date ? formatDate(realKpi.date) : '—'}
                  sources={[
                    {
                      name: 'datos.gob.ar',
                      url: salarioReal.data?.meta.apiUrl,
                    },
                  ]}
                />
              </DashboardCell>
              <DashboardCell span={3}>
                <KpiSlot
                  label="Población"
                  loading={poblacion.isLoading}
                  error={poblacion.isError}
                  value={popKpi.value ?? undefined}
                  format="compact"
                  unit="hab."
                  change={popKpi.changePct}
                  changeAsPercent
                  changeAsRatio={false}
                  sparkline={sparkline(poblacion.data)}
                  footer={popKpi.date ? formatDate(popKpi.date) : '—'}
                  sources={[
                    {
                      name: 'datos.gob.ar',
                      url: poblacion.data?.meta.apiUrl,
                    },
                  ]}
                />
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>
        <DashboardSection
          title="Territorio"
          description="Las provincias con más población."
          icon={Map}
          tone="territory"
        >
          <DashboardGrid>
            <DashboardRow>
              <DashboardCell span={12}>
                <DashboardPanel
                  title="Provincias · top 10"
                  description="Ranking por población"
                  loading={provincias.isLoading}
                  error={provincias.isError ? 'No se pudo cargar provincias' : null}
                  empty={
                    !provincias.isLoading &&
                    !provincias.isError &&
                    topProvincias.length === 0
                  }
                  sourceName="datos.gob.ar"
                  updatedAt={topProvincias[0]?.poblacionFecha ?? undefined}
                  contentClassName="min-h-0 overflow-auto"
                  actions={<DetailLink to="/territorio" />}
                >
                  <DashboardTable
                    data={topProvincias}
                    columns={provinciaColumns}
                    initialSorting={[{ id: 'poblacion', desc: true }]}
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
