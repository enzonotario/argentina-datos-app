import { useMemo } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Link } from '@tanstack/react-router'
import { Briefcase, House, Users } from 'lucide-react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ChangeCell, DashboardTable } from '@/components/tables/DashboardTable'
import { KpiSlot } from '@/features/sociedad/components/KpiSlot'
import { MercadoTrabajoTrimestrePanel } from '@/features/sociedad/components/MercadoTrabajoTrimestrePanel'
import { SociedadSubNav } from '@/features/sociedad/components/SociedadSubNav'
import { displayScale, kpiFromBundle, sparkline } from '@/features/sociedad/lib/display'
import { filterByRange } from '@/features/sociedad/lib/range'
import { toDatedValues } from '@/features/sociedad/lib/stats'
import {
  useActividad,
  useDesempleo,
  useEmpleo,
  useLineaIndigencia,
  usePoblacion,
  usePobreza,
  useRipte,
  useSalarioReal,
  useSalarios,
} from '@/hooks/sociedad'
import { formatCompact, formatCurrency, formatDate, formatNumber } from '@/lib/format'
import { numericPoints } from '@/services/sociedad'
import type { SeriesBundle } from '@/types/sociedad'

function FooterMeta({ date, frequency }: { date?: string | null; frequency: string }) {
  return (
    <span className="text-muted-foreground font-mono text-[10px]">
      {frequency}
      {date ? ` · ${formatDate(date)}` : ''}
    </span>
  )
}

export function SociedadDashboardPage() {
  const desempleo = useDesempleo()
  const actividad = useActividad()
  const empleo = useEmpleo()
  const pobreza = usePobreza('personas')
  const pobrezaHogares = usePobreza('hogares')
  const lineaIndigencia = useLineaIndigencia()
  const poblacion = usePoblacion('anual')
  const salarios = useSalarios()
  const ripte = useRipte()
  const salarioReal = useSalarioReal()

  const desKpi = kpiFromBundle(desempleo.data)
  const empKpi = kpiFromBundle(empleo.data)
  const actKpi = kpiFromBundle(actividad.data)
  const pobKpi = kpiFromBundle(pobreza.data)
  const popKpi = kpiFromBundle(poblacion.data)
  const realKpi = kpiFromBundle(salarioReal.data)
  const indKpi = kpiFromBundle(lineaIndigencia.data)

  const empleoSeries = useMemo(() => {
    const mapBundle = (id: string, name: string, bundle: SeriesBundle | undefined) => ({
      id,
      name,
      type: 'line' as const,
      data: filterByRange(
        toDatedValues(bundle?.points ?? [], { scale: displayScale(bundle) }),
        '5A',
      ),
    })
    return [
      mapBundle('desempleo', 'Desocupación %', desempleo.data),
      mapBundle('empleo', 'Empleo %', empleo.data),
      mapBundle('actividad', 'Actividad %', actividad.data),
    ]
  }, [desempleo.data, empleo.data, actividad.data])

  const pobrezaSeries = useMemo(() => {
    const mapBundle = (id: string, name: string, bundle: SeriesBundle | undefined) => ({
      id,
      name,
      type: 'area' as const,
      data: filterByRange(
        toDatedValues(bundle?.points ?? [], { scale: displayScale(bundle) }),
        'MAX',
      ),
    })
    return [
      mapBundle('personas', 'Personas %', pobreza.data),
      mapBundle('hogares', 'Hogares %', pobrezaHogares.data),
    ]
  }, [pobreza.data, pobrezaHogares.data])

  const salariosSeries = useMemo(() => {
    const real = filterByRange(toDatedValues(salarioReal.data?.points ?? []), '5A')
    const idx = filterByRange(toDatedValues(salarios.data?.points ?? []), '5A')
    return [
      { id: 'nominal', name: 'Índice salarios', type: 'line' as const, data: idx },
      { id: 'real', name: 'Salario real (idx)', type: 'line' as const, data: real },
    ]
  }, [salarios.data, salarioReal.data])

  const empleoTable = useMemo(() => {
    const empMap = new Map(
      numericPoints(empleo.data?.points ?? []).map((p) => [p.date, p.value]),
    )
    const actMap = new Map(
      numericPoints(actividad.data?.points ?? []).map((p) => [p.date, p.value]),
    )
    return [...numericPoints(desempleo.data?.points ?? [])]
      .reverse()
      .slice(0, 16)
      .map((p) => ({
        fecha: p.date,
        desocupacion: p.value * 100,
        empleo: empMap.has(p.date) ? empMap.get(p.date)! * 100 : null,
        actividad: actMap.has(p.date) ? actMap.get(p.date)! * 100 : null,
      }))
  }, [desempleo.data, empleo.data, actividad.data])

  const empleoColumns = useMemo<
    ColumnDef<{
      fecha: string
      desocupacion: number
      empleo: number | null
      actividad: number | null
    }>[]
  >(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'desocupacion',
        header: 'Desoc. %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'empleo',
        header: 'Empleo %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'actividad',
        header: 'Act. %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
    ],
    [],
  )

  const pobrezaTable = useMemo(() => {
    const hogMap = new Map(
      numericPoints(pobrezaHogares.data?.points ?? []).map((p) => [p.date, p.value]),
    )
    return [...numericPoints(pobreza.data?.points ?? [])]
      .reverse()
      .slice(0, 12)
      .map((p, i, arr) => {
        const prev = arr[i + 1]
        const delta = prev ? (p.value - prev.value) * 100 : null
        return {
          fecha: p.date,
          personas: p.value * 100,
          hogares: hogMap.has(p.date) ? hogMap.get(p.date)! * 100 : null,
          delta,
        }
      })
  }, [pobreza.data, pobrezaHogares.data])

  const pobrezaColumns = useMemo<
    ColumnDef<{
      fecha: string
      personas: number
      hogares: number | null
      delta: number | null
    }>[]
  >(
    () => [
      {
        accessorKey: 'fecha',
        header: 'Fecha',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'personas',
        header: 'Personas %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'hogares',
        header: 'Hogares %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatNumber(v)
        },
      },
      {
        accessorKey: 'delta',
        header: 'Δ pp',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : <ChangeCell value={v} asPercent={false} />
        },
      },
    ],
    [],
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Sociedad</h1>
          <p className="text-muted-foreground text-xs">
            Empleo, pobreza, población y salarios — datos INDEC / Series API
          </p>
        </div>
        <SociedadSubNav />
      </div>

      <div className="flex flex-col gap-6">
        <DashboardSection
          title="Trabajo"
          description="Personas que buscan empleo y cuántas están ocupadas."
          icon={Briefcase}
          tone="activity"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={4}>
                <KpiSlot
                  label="Desocupación"
                  loading={desempleo.isLoading}
                  error={desempleo.isError}
                  value={desKpi.value ?? undefined}
                  unit="%"
                  change={desKpi.change ?? undefined}
                  changeAsPercent={false}
                  sparkline={sparkline(desempleo.data)}
                  footer={<FooterMeta frequency="Trimestral" date={desKpi.date} />}
                  sources={[{ name: 'datos.gob.ar', url: desempleo.data?.meta.apiUrl }]}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <KpiSlot
                  label="Empleo"
                  loading={empleo.isLoading}
                  error={empleo.isError}
                  value={empKpi.value ?? undefined}
                  unit="%"
                  change={empKpi.change ?? undefined}
                  changeAsPercent={false}
                  sparkline={sparkline(empleo.data)}
                  footer={<FooterMeta frequency="Trimestral" date={empKpi.date} />}
                  sources={[{ name: 'datos.gob.ar', url: empleo.data?.meta.apiUrl }]}
                />
              </DashboardCell>
              <DashboardCell span={4}>
                <KpiSlot
                  label="Actividad"
                  loading={actividad.isLoading}
                  error={actividad.isError}
                  value={actKpi.value ?? undefined}
                  unit="%"
                  change={actKpi.change ?? undefined}
                  changeAsPercent={false}
                  sparkline={sparkline(actividad.data)}
                  footer={<FooterMeta frequency="Trimestral" date={actKpi.date} />}
                  sources={[{ name: 'datos.gob.ar', url: actividad.data?.meta.apiUrl }]}
                />
              </DashboardCell>
            </DashboardRow>

            <DashboardRow>
              <DashboardCell span={12}>
                <MercadoTrabajoTrimestrePanel />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={7}>
                <DashboardPanel
                  title="Mercado laboral"
                  description="EPH continua — tasas"
                  sourceName="datos.gob.ar"
                  sourceUrl={desempleo.data?.meta.apiUrl}
                  updatedAt={desKpi.date ?? undefined}
                  loading={desempleo.isLoading || empleo.isLoading || actividad.isLoading}
                  error={
                    desempleo.isError && empleo.isError && actividad.isError
                      ? 'No se pudieron cargar series de empleo'
                      : null
                  }
                  empty={
                    !desempleo.isLoading &&
                    !desempleo.isError &&
                    (desempleo.data?.points.length ?? 0) === 0
                  }
                  actions={
                    <Link
                      to="/sociedad/empleo"
                      className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
                    >
                      Detalle
                    </Link>
                  }
                >
                  <TimeSeriesChart series={empleoSeries} height={220} />
                </DashboardPanel>
              </DashboardCell>
              <DashboardCell span={5}>
                <DashboardPanel
                  title="Empleo · historial"
                  description="Últimos trimestres"
                  sourceName="datos.gob.ar"
                  updatedAt={desKpi.date ?? undefined}
                  loading={desempleo.isLoading}
                  error={desempleo.isError ? 'Error al cargar desocupación' : null}
                  empty={
                    !desempleo.isLoading && !desempleo.isError && empleoTable.length === 0
                  }
                  contentClassName="min-h-0 overflow-auto"
                >
                  <DashboardTable
                    data={empleoTable}
                    columns={empleoColumns}
                    initialSorting={[{ id: 'fecha', desc: true }]}
                  />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection
          title="Pobreza"
          description="Hogares que no llegan a la canasta y el valor de la línea de indigencia."
          icon={House}
          tone="risk"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={6}>
                <KpiSlot
                  label="Pobreza (personas)"
                  loading={pobreza.isLoading}
                  error={pobreza.isError}
                  value={pobKpi.value ?? undefined}
                  unit="%"
                  change={pobKpi.change ?? undefined}
                  changeAsPercent={false}
                  sparkline={sparkline(pobreza.data)}
                  footer={<FooterMeta frequency="Semestral" date={pobKpi.date} />}
                  sources={[{ name: 'datos.gob.ar', url: pobreza.data?.meta.apiUrl }]}
                />
              </DashboardCell>
              <DashboardCell span={6}>
                <KpiSlot
                  label="Línea indigencia"
                  loading={lineaIndigencia.isLoading}
                  error={lineaIndigencia.isError}
                  value={indKpi.value ?? undefined}
                  format="compact"
                  unit="ARS"
                  change={indKpi.changePct ?? undefined}
                  changeAsPercent
                  changeAsRatio={false}
                  sparkline={sparkline(lineaIndigencia.data)}
                  footer={<FooterMeta frequency="Mensual" date={indKpi.date} />}
                  sources={[
                    {
                      name: 'datos.gob.ar',
                      url: lineaIndigencia.data?.meta.apiUrl,
                    },
                  ]}
                />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={7}>
                <DashboardPanel
                  title="Pobreza"
                  description="Incidencia EPH — personas y hogares"
                  sourceName="datos.gob.ar"
                  sourceUrl={pobreza.data?.meta.apiUrl}
                  updatedAt={pobKpi.date ?? undefined}
                  loading={pobreza.isLoading || pobrezaHogares.isLoading}
                  error={
                    pobreza.isError && pobrezaHogares.isError
                      ? 'No se pudieron cargar series de pobreza'
                      : null
                  }
                  empty={
                    !pobreza.isLoading &&
                    !pobreza.isError &&
                    (pobreza.data?.points.length ?? 0) === 0
                  }
                  actions={
                    <Link
                      to="/sociedad/pobreza"
                      className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
                    >
                      Detalle
                    </Link>
                  }
                  footer={
                    <span className="text-muted-foreground font-mono text-[10px]">
                      Incidencia de indigencia %: sin serie nacional vigente (solo líneas
                      en ARS)
                    </span>
                  }
                >
                  <TimeSeriesChart series={pobrezaSeries} height={220} />
                </DashboardPanel>
              </DashboardCell>
              <DashboardCell span={5}>
                <DashboardPanel
                  title="Pobreza · historial"
                  description="Semestres recientes"
                  sourceName="datos.gob.ar"
                  updatedAt={pobKpi.date ?? undefined}
                  loading={pobreza.isLoading}
                  error={pobreza.isError ? 'Error al cargar pobreza' : null}
                  empty={
                    !pobreza.isLoading && !pobreza.isError && pobrezaTable.length === 0
                  }
                  contentClassName="min-h-0 overflow-auto"
                >
                  <DashboardTable
                    data={pobrezaTable}
                    columns={pobrezaColumns}
                    initialSorting={[{ id: 'fecha', desc: true }]}
                  />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection
          title="Población y salarios"
          description="Cuántos habitantes hay y cómo se mueven los sueldos."
          icon={Users}
          tone="social"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={6}>
                <KpiSlot
                  label="Población"
                  loading={poblacion.isLoading}
                  error={poblacion.isError}
                  value={popKpi.value ?? undefined}
                  format="compact"
                  unit="hab."
                  change={popKpi.changePct ?? undefined}
                  changeAsPercent
                  changeAsRatio={false}
                  sparkline={sparkline(poblacion.data)}
                  footer={<FooterMeta frequency="Anual" date={popKpi.date} />}
                  sources={[{ name: 'datos.gob.ar', url: poblacion.data?.meta.apiUrl }]}
                />
              </DashboardCell>
              <DashboardCell span={6}>
                <KpiSlot
                  label="Salario real (idx)"
                  loading={salarioReal.isLoading}
                  error={salarioReal.isError}
                  value={realKpi.value ?? undefined}
                  unit="idx"
                  change={realKpi.changePct ?? undefined}
                  changeAsPercent
                  changeAsRatio={false}
                  sparkline={sparkline(salarioReal.data)}
                  footer={<FooterMeta frequency="Mensual" date={realKpi.date} />}
                  sources={[{ name: 'datos.gob.ar', url: salarioReal.data?.meta.apiUrl }]}
                />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={6}>
                <DashboardPanel
                  title="Salarios"
                  description="Índice nominal vs salario real (salarios/IPC)"
                  sourceName="datos.gob.ar"
                  sourceUrl={salarios.data?.meta.apiUrl}
                  updatedAt={realKpi.date ?? undefined}
                  loading={salarios.isLoading || salarioReal.isLoading}
                  error={
                    salarios.isError && salarioReal.isError
                      ? 'No se pudieron cargar salarios'
                      : null
                  }
                  empty={
                    !salarios.isLoading &&
                    !salarios.isError &&
                    (salarios.data?.points.length ?? 0) === 0
                  }
                >
                  <TimeSeriesChart series={salariosSeries} height={200} />
                </DashboardPanel>
              </DashboardCell>
              <DashboardCell span={6}>
                <DashboardPanel
                  title="Indicadores sociales"
                  description="Últimos valores disponibles"
                  sourceName="datos.gob.ar"
                  updatedAt={popKpi.date ?? undefined}
                  loading={poblacion.isLoading && ripte.isLoading}
                >
                  <dl className="grid grid-cols-2 gap-2 p-1 font-mono text-xs">
                    <div className="border-border rounded-sm border p-2">
                      <dt className="text-muted-foreground text-[10px] tracking-wider uppercase">
                        Población
                      </dt>
                      <dd className="tabular-nums">
                        {popKpi.value != null ? formatCompact(popKpi.value) : '—'}
                      </dd>
                    </div>
                    <div className="border-border rounded-sm border p-2">
                      <dt className="text-muted-foreground text-[10px] tracking-wider uppercase">
                        RIPTE
                      </dt>
                      <dd className="tabular-nums">
                        {(() => {
                          const k = kpiFromBundle(ripte.data)
                          return k.value != null
                            ? formatCurrency(k.value)
                            : ripte.isError
                              ? 'Error'
                              : '—'
                        })()}
                      </dd>
                    </div>
                    <div className="border-border rounded-sm border p-2">
                      <dt className="text-muted-foreground text-[10px] tracking-wider uppercase">
                        Línea indigencia
                      </dt>
                      <dd className="tabular-nums">
                        {indKpi.value != null ? formatCurrency(indKpi.value) : '—'}
                      </dd>
                    </div>
                    <div className="border-border rounded-sm border p-2">
                      <dt className="text-muted-foreground text-[10px] tracking-wider uppercase">
                        Ver población
                      </dt>
                      <dd>
                        <Link
                          to="/sociedad/poblacion"
                          className="underline-offset-2 hover:underline"
                        >
                          Detalle →
                        </Link>
                      </dd>
                    </div>
                  </dl>
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>
      </div>
    </div>
  )
}
