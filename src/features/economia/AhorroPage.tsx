import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Badge } from '@/components/ui/badge'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { CaucionesPanel } from '@/features/economia/components/CaucionesPanel'
import { CriptopesosPanel } from '@/features/economia/components/CriptopesosPanel'
import { PlazoFijoPrecancelablePanel } from '@/features/economia/components/PlazoFijoPrecancelablePanel'
import { PlazoFijoUsdPanel } from '@/features/economia/components/PlazoFijoUsdPanel'
import { PlazoFijoUvaPagoPeriodicoPanel } from '@/features/economia/components/PlazoFijoUvaPagoPeriodicoPanel'
import { RemesasPanel } from '@/features/economia/components/RemesasPanel'
import { RendimientosEntidadPanel } from '@/features/economia/components/RendimientosEntidadPanel'
import { TasaRealHoyPanel } from '@/features/economia/components/TasaRealHoyPanel'
import { KpiSlot } from '@/features/economia/components/KpiSlot'
import {
  useCuentasRemuneradasArs,
  useCuentasRemuneradasUsd,
  useFciComparatasas,
  useFciHistorico,
  useHipotecariosUva,
  useInflacionMensual,
  usePlazoFijo,
  useRendimientos,
} from '@/hooks/economia'
import { formatCompact, formatDate, formatNumber } from '@/lib/format'
import {
  AHORRO_ENDPOINTS,
  AHORRO_SOURCES,
  CUENTAS_ARS_FRESHNESS_DAYS,
  REAL_RATE_FORMULA,
  bestCuentaRemuneradaArs,
  bestHipotecarioUva,
  bestMoneyMarket,
  bestPlazoFijo,
  cuentaKpiFooter,
  flattenBilleterasArs,
  median,
  moneyMarketArsFunds,
  rateToPercent,
  realMonthlyRateFromTna,
  slugificarNombreFondo,
  toCuentaRemuneradaArsRows,
  toHipotecarioUvaRows,
  toPlazoFijoRows,
} from '@/services/ahorro'
import { ECONOMIA_SOURCES, lastFechaValor } from '@/services/economia'
import type {
  BilleteraArsRow,
  CuentaRemuneradaArsRow,
  CuentaRemuneradaUsd,
  FciFondo,
  HipotecarioUvaRow,
  PlazoFijoRow,
} from '@/types/ahorro'
import { cn } from '@/lib/utils'

const FCI_TOP_N = 20

function RateBar({ value, max }: { value: number | null; max: number }) {
  if (value == null || !Number.isFinite(value) || max <= 0) {
    return <span className="font-mono tabular-nums">—</span>
  }
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className="flex min-w-[7rem] items-center gap-2">
      <span className="w-12 shrink-0 text-right font-mono tabular-nums">
        {formatNumber(value)}
      </span>
      <div className="bg-muted h-1.5 min-w-0 flex-1 overflow-hidden rounded-sm">
        <div className="bg-foreground/70 h-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function AhorroPage() {
  const plazoFijoQ = usePlazoFijo()
  const rendimientosQ = useRendimientos()
  const cuentasArsQ = useCuentasRemuneradasArs()
  const cuentasUsdQ = useCuentasRemuneradasUsd()
  const fciQ = useFciComparatasas()
  const inflacionQ = useInflacionMensual()
  const hipotecariosQ = useHipotecariosUva()

  const [selectedFund, setSelectedFund] = useState<string | null>(null)

  const pfRows = useMemo(
    () => toPlazoFijoRows(plazoFijoQ.data ?? []),
    [plazoFijoQ.data],
  )
  const billeteras = useMemo(
    () => flattenBilleterasArs(rendimientosQ.data ?? []),
    [rendimientosQ.data],
  )
  const mmFunds = useMemo(() => moneyMarketArsFunds(fciQ.data), [fciQ.data])
  const mmTop = useMemo(() => mmFunds.slice(0, FCI_TOP_N), [mmFunds])

  const bestPf = useMemo(() => bestPlazoFijo(pfRows), [pfRows])
  const medianPf = useMemo(() => {
    const vals = pfRows
      .map((r) => r.tnaClientes)
      .filter((v): v is number => v != null && Number.isFinite(v))
    return median(vals)
  }, [pfRows])
  const cuentasArs = useMemo(
    () => toCuentaRemuneradaArsRows(cuentasArsQ.data ?? []),
    [cuentasArsQ.data],
  )
  const bestCuenta = useMemo(() => bestCuentaRemuneradaArs(cuentasArs), [cuentasArs])
  const cuentasArsMax = useMemo(
    () => Math.max(0, ...cuentasArs.map((r) => r.tnaPercent)),
    [cuentasArs],
  )
  const bestMm = useMemo(() => bestMoneyMarket(mmFunds), [mmFunds])
  const hipotecarios = useMemo(
    () => toHipotecarioUvaRows(hipotecariosQ.data ?? []),
    [hipotecariosQ.data],
  )
  const bestHipotecario = useMemo(
    () => bestHipotecarioUva(hipotecarios),
    [hipotecarios],
  )
  const lastCpi = lastFechaValor(inflacionQ.data ?? [])
  const bestPfTna = bestPf?.tnaClientes ?? bestPf?.tnaBest ?? null
  const realRate = realMonthlyRateFromTna(bestPfTna, lastCpi?.valor ?? null)

  const pfMax = useMemo(
    () => Math.max(0, ...pfRows.map((r) => r.tnaClientes ?? r.tnaBest ?? 0)),
    [pfRows],
  )
  const billeteraMax = useMemo(
    () => Math.max(0, ...billeteras.map((r) => r.apy)),
    [billeteras],
  )
  const mmMax = useMemo(
    () => Math.max(0, ...mmTop.map((f) => f.rendimientos?.tnaEstimada ?? 0)),
    [mmTop],
  )

  const selectedSlug =
    selectedFund ?? (mmTop[0] ? slugificarNombreFondo(mmTop[0].nombre) : null)
  const historicoQ = useFciHistorico(selectedSlug)

  const historicoSeries = useMemo(() => {
    const points = (historicoQ.data?.historico ?? [])
      .filter((p) => p.valorCuotaparte != null)
      .map((p) => ({ date: p.fecha, value: p.valorCuotaparte as number }))
    if (!points.length) return []
    return [
      {
        id: 'vcp',
        name: historicoQ.data?.nombre ?? 'Valor cuotaparte',
        type: 'line' as const,
        data: points,
      },
    ]
  }, [historicoQ.data])

  const cuentasUsd = useMemo(() => {
    return [...(cuentasUsdQ.data ?? [])].sort(
      (a, b) => (rateToPercent(b.tasa) ?? 0) - (rateToPercent(a.tasa) ?? 0),
    )
  }, [cuentasUsdQ.data])

  const pfColumns = useMemo<ColumnDef<PlazoFijoRow>[]>(
    () => [
      {
        accessorKey: 'entidad',
        header: 'Banco',
        cell: ({ getValue }) => (
          <span className="max-w-[18rem] truncate" title={getValue<string>()}>
            {getValue<string>()}
          </span>
        ),
      },
      {
        accessorKey: 'tnaClientes',
        header: 'TNA clientes',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <RateBar value={getValue<number | null>()} max={pfMax || 1} />
        ),
      },
      {
        accessorKey: 'tnaNoClientes',
        header: 'TNA no clientes',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null || v === 0 ? '—' : `${formatNumber(v)}%`
        },
      },
    ],
    [pfMax],
  )

  const cuentaArsColumns = useMemo<ColumnDef<CuentaRemuneradaArsRow>[]>(
    () => [
      {
        accessorKey: 'nombre',
        header: 'Entidad',
        cell: ({ row }) => {
          const r = row.original
          return (
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="max-w-[14rem] truncate" title={r.fondo}>
                {r.nombre}
              </span>
              {r.condicionesEspeciales ? (
                <Badge
                  variant="outline"
                  className="h-4 px-1.5 font-mono text-[9px] uppercase"
                >
                  Condiciones especiales
                </Badge>
              ) : null}
              {r.plazoMinDias > 0 ? (
                <Badge
                  variant="outline"
                  className="h-4 px-1.5 font-mono text-[9px] uppercase"
                >
                  {r.plazoMaxDias > r.plazoMinDias
                    ? `Plazo ${r.plazoMinDias}–${r.plazoMaxDias} d`
                    : `Plazo ${r.plazoMinDias} d`}
                </Badge>
              ) : null}
              {r.stale ? (
                <Badge
                  variant="outline"
                  className="h-4 px-1.5 font-mono text-[9px] text-amber-600 uppercase dark:text-amber-400"
                >
                  Desactualizada
                </Badge>
              ) : null}
            </div>
          )
        },
      },
      {
        accessorKey: 'tnaPercent',
        header: 'TNA',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <RateBar value={getValue<number>()} max={cuentasArsMax || 1} />
        ),
      },
      {
        accessorKey: 'teaPercent',
        header: 'TEA',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : `${formatNumber(v)}%`
        },
      },
      {
        accessorKey: 'tope',
        header: 'Tope',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? 'Sin tope' : `$${formatNumber(v, { maximumFractionDigits: 0 })}`
        },
      },
      {
        accessorKey: 'condicionesCorto',
        header: 'Condiciones',
        enableSorting: false,
        cell: ({ row }) => {
          const r = row.original
          const text = r.condicionesCorto ?? r.condiciones
          return (
            <span
              className="text-muted-foreground block max-w-[22rem] truncate"
              title={r.condiciones ?? text ?? undefined}
            >
              {text ?? '—'}
            </span>
          )
        },
      },
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => {
          const f = getValue<string | null>()
          return f ? formatDate(f) : '—'
        },
      },
    ],
    [cuentasArsMax],
  )

  const billeteraColumns = useMemo<ColumnDef<BilleteraArsRow>[]>(
    () => [
      { accessorKey: 'entidad', header: 'Entidad' },
      {
        accessorKey: 'apy',
        header: 'APY',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <RateBar value={getValue<number>()} max={billeteraMax || 1} />
        ),
      },
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => {
          const f = getValue<string | null>()
          return f ? formatDate(f) : '—'
        },
      },
    ],
    [billeteraMax],
  )

  const usdColumns = useMemo<ColumnDef<CuentaRemuneradaUsd>[]>(
    () => [
      { accessorKey: 'entidad', header: 'Entidad' },
      {
        id: 'tna',
        header: 'TNA',
        accessorFn: (r) => rateToPercent(r.tasa),
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : `${formatNumber(v)}%`
        },
      },
      {
        accessorKey: 'tope',
        header: 'Tope USD',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null | undefined>()
          if (v == null || v === 0) return '—'
          return formatNumber(v, { maximumFractionDigits: 0 })
        },
      },
    ],
    [],
  )

  const hipotecarioBarItems = useMemo(
    () =>
      hipotecarios.map((r, i) => ({
        label: r.entidad,
        value: r.tnaPercent,
        highlight: i === 0,
      })),
    [hipotecarios],
  )

  const hipotecarioColumns = useMemo<ColumnDef<HipotecarioUvaRow>[]>(
    () => [
      { accessorKey: 'entidad', header: 'Entidad' },
      {
        accessorKey: 'tnaPercent',
        header: 'TNA',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => `${formatNumber(getValue<number>())}%`,
      },
      {
        accessorKey: 'plazoMaxAnios',
        header: 'Plazo máx.',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : `${formatNumber(v, { maximumFractionDigits: 0 })} años`
        },
      },
      {
        accessorKey: 'relacionCuotaIngreso',
        header: 'Cuota/ingreso',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
      {
        accessorKey: 'financiamiento',
        header: 'Financiamiento',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
    ],
    [],
  )

  const fciColumns = useMemo<ColumnDef<FciFondo>[]>(
    () => [
      {
        accessorKey: 'nombre',
        header: 'Fondo',
        cell: ({ getValue }) => {
          const name = getValue<string>()
          const slug = slugificarNombreFondo(name)
          const active = slug === selectedSlug
          return (
            <button
              type="button"
              className={cn(
                'max-w-[16rem] truncate text-left hover:underline',
                active && 'text-foreground font-medium',
              )}
              title={name}
              onClick={() => setSelectedFund(slug)}
            >
              {name}
            </button>
          )
        },
      },
      {
        id: 'tna',
        header: 'TNA est.',
        accessorFn: (r) => r.rendimientos?.tnaEstimada ?? null,
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <RateBar value={getValue<number | null>()} max={mmMax || 1} />
        ),
      },
      {
        id: 'unMes',
        header: '1M %',
        accessorFn: (r) => r.rendimientos?.unMes ?? null,
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'patrimonio',
        header: 'Patrimonio',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null | undefined>()
          return v == null ? '—' : formatCompact(v)
        },
      },
      {
        accessorKey: 'administradora',
        header: 'Administradora',
        cell: ({ getValue }) => (
          <span className="text-muted-foreground max-w-[10rem] truncate">
            {getValue<string | null | undefined>() ?? '—'}
          </span>
        ),
      },
    ],
    [mmMax, selectedSlug],
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Ahorro y tasas</h1>
          <p className="text-muted-foreground text-xs">
            <GlossaryText text="Plazo fijo, cuentas remuneradas y billeteras, FCI money market, créditos UVA e inflación real." />
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <DashboardGrid>
        <DashboardRow height={KPI_ROW_HEIGHT}>
          <DashboardCell span={2}>
            <KpiSlot
              label="Mejor PF TNA"
              loading={plazoFijoQ.isLoading}
              error={plazoFijoQ.isError}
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
          <DashboardCell span={2}>
            <KpiSlot
              label="Mediana PF TNA"
              loading={plazoFijoQ.isLoading}
              error={plazoFijoQ.isError}
              value={medianPf ?? undefined}
              unit="% TNA"
              footer={`TNA clientes · ${pfRows.length} bancos`}
              sources={[
                {
                  name: AHORRO_SOURCES.plazoFijo.agency,
                  url: AHORRO_SOURCES.plazoFijo.url,
                },
              ]}
            />
          </DashboardCell>
          <DashboardCell span={2}>
            <KpiSlot
              label="Mejor cuenta / billetera"
              panelKey="mejor-billetera"
              loading={cuentasArsQ.isLoading}
              error={cuentasArsQ.isError}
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
          <DashboardCell span={2}>
            <KpiSlot
              label="Mejor money market"
              loading={fciQ.isLoading}
              error={fciQ.isError}
              value={bestMm?.rendimientos?.tnaEstimada ?? undefined}
              unit="% TNA"
              footer={bestMm?.nombre ?? '—'}
              footerTitle={bestMm?.nombre}
              sources={[
                {
                  name: AHORRO_SOURCES.fci.agency,
                  url: AHORRO_SOURCES.fci.url,
                },
              ]}
            />
          </DashboardCell>
          <DashboardCell span={2}>
            <KpiSlot
              label="Inflación mensual"
              loading={inflacionQ.isLoading}
              error={inflacionQ.isError}
              value={lastCpi?.valor}
              unit="%"
              footer={lastCpi ? formatDate(lastCpi.fecha) : '—'}
              sources={[
                {
                  name: ECONOMIA_SOURCES.inflacion.agency,
                  url: ECONOMIA_SOURCES.inflacion.url,
                },
              ]}
            />
          </DashboardCell>
          <DashboardCell span={2}>
            <KpiSlot
              label="Mejor hipotecario UVA"
              loading={hipotecariosQ.isLoading}
              error={hipotecariosQ.isError}
              value={bestHipotecario?.tnaPercent}
              unit="% TNA"
              footer={bestHipotecario?.entidad ?? '—'}
              footerTitle={bestHipotecario?.entidad}
              sources={[
                {
                  name: AHORRO_SOURCES.hipotecariosUva.agency,
                  url: AHORRO_SOURCES.hipotecariosUva.url,
                },
              ]}
            />
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <TasaRealHoyPanel actions={null} />
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <DashboardPanel
              title="Plazo fijo por banco"
              description="TNA clientes / no clientes · bar = TNA clientes"
              loading={plazoFijoQ.isLoading}
              error={plazoFijoQ.isError ? 'No se pudo cargar plazo fijo' : null}
              empty={!plazoFijoQ.isLoading && !plazoFijoQ.isError && pfRows.length === 0}
              sourceName="ArgentinaDatos"
              sourceUrl={AHORRO_ENDPOINTS.plazoFijo}
            >
              <DashboardTable
                data={pfRows}
                columns={pfColumns}
                initialSorting={[{ id: 'tnaClientes', desc: true }]}
              />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <DashboardPanel
              title="Cuentas remuneradas y billeteras (ARS)"
              panelKey="billeteras-cuentas-remuneradas-ars"
              description={`TNA en pesos · el KPI toma la mejor con disponibilidad inmediata (T+0), sin condiciones especiales y tasa de los últimos ${CUENTAS_ARS_FRESHNESS_DAYS} días`}
              loading={cuentasArsQ.isLoading}
              error={
                cuentasArsQ.isError
                  ? 'No se pudo cargar cuentas remuneradas'
                  : null
              }
              empty={
                !cuentasArsQ.isLoading &&
                !cuentasArsQ.isError &&
                cuentasArs.length === 0
              }
              sourceName="ArgentinaDatos"
              sourceUrl={AHORRO_ENDPOINTS.cuentasRemuneradasArs}
              updatedAt={cuentasArs.find((r) => !r.stale)?.fecha ?? undefined}
            >
              <DashboardTable
                data={cuentasArs}
                columns={cuentaArsColumns}
                initialSorting={[{ id: 'tnaPercent', desc: true }]}
              />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={7}>
            <DashboardPanel
              title="Billeteras cripto (APY)"
              description="APY en pesos de billeteras y exchanges cripto"
              loading={rendimientosQ.isLoading}
              error={
                rendimientosQ.isError ? 'No se pudo cargar rendimientos' : null
              }
              empty={
                !rendimientosQ.isLoading &&
                !rendimientosQ.isError &&
                billeteras.length === 0
              }
              sourceName="ArgentinaDatos"
              sourceUrl={AHORRO_ENDPOINTS.rendimientos}
            >
              <DashboardTable
                data={billeteras}
                columns={billeteraColumns}
                initialSorting={[{ id: 'apy', desc: true }]}
              />
            </DashboardPanel>
          </DashboardCell>
          <DashboardCell span={5}>
            <DashboardPanel
              title="Cuentas remuneradas USD"
              description="Tasa anual · tope si aplica"
              loading={cuentasUsdQ.isLoading}
              error={
                cuentasUsdQ.isError ? 'No se pudo cargar cuentas USD' : null
              }
              empty={
                !cuentasUsdQ.isLoading &&
                !cuentasUsdQ.isError &&
                cuentasUsd.length === 0
              }
              sourceName="ArgentinaDatos"
              sourceUrl={AHORRO_ENDPOINTS.cuentasRemuneradasUsd}
            >
              <DashboardTable
                data={cuentasUsd}
                columns={usdColumns}
                initialSorting={[{ id: 'tna', desc: true }]}
              />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={7}>
            <DashboardPanel
              title="FCI money market (ARS)"
              description={`Top ${FCI_TOP_N} por TNA estimada · click para histórico`}
              loading={fciQ.isLoading}
              error={fciQ.isError ? 'No se pudo cargar FCI' : null}
              empty={!fciQ.isLoading && !fciQ.isError && mmTop.length === 0}
              sourceName="ArgentinaDatos"
              sourceUrl={AHORRO_ENDPOINTS.fciComparatasas}
              updatedAt={fciQ.data?.fechaActualizacion}
              updatedAtPattern="dd/MM HH:mm"
            >
              <DashboardTable
                data={mmTop}
                columns={fciColumns}
                initialSorting={[{ id: 'tna', desc: true }]}
              />
            </DashboardPanel>
          </DashboardCell>
          <DashboardCell span={5}>
            <DashboardPanel
              title="Histórico fondo"
              description={historicoQ.data?.nombre ?? 'Seleccioná un fondo'}
              loading={Boolean(selectedSlug) && historicoQ.isLoading}
              error={
                historicoQ.isError ? 'No se pudo cargar histórico del fondo' : null
              }
              empty={
                !historicoQ.isLoading &&
                !historicoQ.isError &&
                historicoSeries.length === 0
              }
              emptyMessage={
                selectedSlug
                  ? 'Sin serie histórica'
                  : 'Elegí un fondo en la tabla'
              }
              sourceName="ArgentinaDatos"
              sourceUrl={
                selectedSlug
                  ? AHORRO_ENDPOINTS.fciHistorico(selectedSlug)
                  : AHORRO_ENDPOINTS.fciComparatasas
              }
              updatedAt={historicoQ.data?.fechaActualizacion}
              updatedAtPattern="dd/MM HH:mm"
            >
              <TimeSeriesChart
                series={historicoSeries}
                height={260}
                showLegend={false}
              />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={5}>
            <DashboardPanel
              title="Créditos hipotecarios UVA"
              description="TNA ascendente · menor = mejor · destacado = mejor oferta"
              loading={hipotecariosQ.isLoading}
              error={
                hipotecariosQ.isError
                  ? 'No se pudo cargar créditos hipotecarios UVA'
                  : null
              }
              empty={
                !hipotecariosQ.isLoading &&
                !hipotecariosQ.isError &&
                hipotecarios.length === 0
              }
              sourceName="ArgentinaDatos"
              sourceUrl={AHORRO_ENDPOINTS.hipotecariosUva}
            >
              <HorizontalBarChart
                items={hipotecarioBarItems}
                unit="%"
                height={Math.max(220, hipotecarios.length * 22 + 40)}
              />
            </DashboardPanel>
          </DashboardCell>
          <DashboardCell span={7}>
            <DashboardPanel
              title="Tabla hipotecarios UVA"
              description="Entidad · TNA · plazo · cuota/ingreso · financiamiento"
              loading={hipotecariosQ.isLoading}
              error={
                hipotecariosQ.isError
                  ? 'No se pudo cargar créditos hipotecarios UVA'
                  : null
              }
              empty={
                !hipotecariosQ.isLoading &&
                !hipotecariosQ.isError &&
                hipotecarios.length === 0
              }
              sourceName="ArgentinaDatos"
              sourceUrl={AHORRO_ENDPOINTS.hipotecariosUva}
            >
              <DashboardTable
                data={hipotecarios}
                columns={hipotecarioColumns}
                initialSorting={[{ id: 'tnaPercent', desc: false }]}
              />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <PlazoFijoUvaPagoPeriodicoPanel />
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <PlazoFijoPrecancelablePanel />
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={6}>
            <PlazoFijoUsdPanel />
          </DashboardCell>
          <DashboardCell span={6}>
            <CaucionesPanel />
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={5}>
            <CriptopesosPanel />
          </DashboardCell>
          <DashboardCell span={7}>
            <RendimientosEntidadPanel />
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <RemesasPanel />
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <DashboardPanel
              title="Tasa real — fórmula"
              sourceName="ArgentinaDatos"
              sourceUrl={AHORRO_ENDPOINTS.plazoFijo}
            >
              <p className="text-muted-foreground font-mono text-[11px] leading-relaxed">
                {REAL_RATE_FORMULA}
                <br />
                Mejor PF TNA {bestPfTna == null ? '—' : `${formatNumber(bestPfTna)}%`}{' '}
                · CPI mensual{' '}
                {lastCpi ? `${formatNumber(lastCpi.valor)}% (${formatDate(lastCpi.fecha)})` : '—'}{' '}
                · r_m{' '}
                {realRate == null ? '—' : `${formatNumber(realRate)}%`}
              </p>
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>
    </div>
  )
}
