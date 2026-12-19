import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { MetricCard } from '@/components/metrics/MetricCard'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialDialog } from '@/components/panels/HistorialDialog'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { DetailPageShell } from '@/features/gobierno/components/DetailPageShell'
import {
  cerByYearFromEjecucion,
  corteNote,
  ejecucionPct,
  finalidadChartValue,
  finalidadTotal,
  finalidadUnidadLabel,
  finalidadYear,
  formatPresupuestoMillones,
  formatShare,
  latestClosedEjecucion,
  partialEjecucion,
  pibByYear,
  PRESUPUESTO_MILLONES_NOTE,
  previousClosedEjecucion,
  realChangeRatio,
  socialShares,
  stackedPercentAxisMax,
  toConstantPesos,
  yearDate,
} from '@/features/gobierno/lib/presupuesto'
import { usePresupuestoEjecucion, usePresupuestoFinalidad } from '@/hooks/gobierno'
import { formatDate } from '@/lib/format'
import { PRESUPUESTO_SOURCES } from '@/services/presupuesto'
import type {
  PresupuestoEjecucionPunto,
  PresupuestoFinalidadAnio,
  UnidadFinalidad,
} from '@/types/presupuesto'

const SOURCE_BADGES = [PRESUPUESTO_SOURCES.ejecucion]

const UNIDAD_TABS: { id: UnidadFinalidad; label: string }[] = [
  { id: 'share', label: '% del total' },
  { id: 'constante', label: 'Pesos constantes' },
  { id: 'pib', label: '% del PIB' },
]

type CreditUnidad = 'constante' | 'nominal'
type CreditVista = 'montos' | 'ejecucion'

const CREDIT_UNIDAD_TABS: { id: CreditUnidad; label: string }[] = [
  { id: 'constante', label: 'Pesos constantes' },
  { id: 'nominal', label: 'Nominal' },
]

const CREDIT_VISTA_TABS: { id: CreditVista; label: string }[] = [
  { id: 'montos', label: 'Montos' },
  { id: 'ejecucion', label: '% de ejecución' },
]

export function PresupuestoNacionalPage() {
  const ejecucion = usePresupuestoEjecucion()
  const finalidad = usePresupuestoFinalidad()
  const [unidad, setUnidad] = useState<UnidadFinalidad>('share')
  const [creditUnidad, setCreditUnidad] = useState<CreditUnidad>('constante')
  const [creditVista, setCreditVista] = useState<CreditVista>('montos')
  const [selectedFinalidadId, setSelectedFinalidadId] = useState<number>(3)
  const [selectedYearOverride, setSelectedYearOverride] = useState<number | null>(null)

  const closed = latestClosedEjecucion(ejecucion.data)
  const previous = previousClosedEjecucion(ejecucion.data, closed)
  const partial = partialEjecucion(ejecucion.data)
  const closedYear = closed?.anio ?? null
  const selectedYear = selectedYearOverride ?? closedYear
  const selectedFinalidadYear = finalidadYear(finalidad.data, selectedYear)
  const closedFinalidad = finalidadYear(finalidad.data, closedYear)
  const shares = socialShares(closedFinalidad)
  const cerMap = useMemo(() => cerByYearFromEjecucion(ejecucion.data), [ejecucion.data])
  const pibMap = useMemo(() => pibByYear(ejecucion.data), [ejecucion.data])
  const cerRef = closedYear != null ? (cerMap.get(closedYear) ?? null) : null

  const realVar =
    closed && previous
      ? realChangeRatio(
          closed.creditoDevengado,
          previous.creditoDevengado,
          closed.cerPromedioAnio,
          previous.cerPromedioAnio,
        )
      : null

  const finalidadIds = useMemo(() => {
    const names = new Map<number, string>()
    for (const year of finalidad.data?.serie ?? []) {
      for (const item of year.finalidades) names.set(item.id, item.nombre)
    }
    return [...names.entries()].sort((a, b) => a[0] - b[0])
  }, [finalidad.data])

  const stackedSeries = finalidadIds.map(([id, nombre]) => ({
    id: String(id),
    name: nombre,
    type: 'bar' as const,
    stack: 'finalidad',
    data: (finalidad.data?.serie ?? [])
      .map((year) => {
        const item = year.finalidades.find((row) => row.id === id)
        const total = finalidadTotal(year)
        const cerYear = cerMap.get(year.anio)
        if (!item || total == null || cerYear == null) return null
        const value = finalidadChartValue(
          item.devengado,
          unidad,
          total,
          pibMap.get(year.anio),
          cerYear,
          cerRef,
        )
        if (value == null) return null
        return { date: yearDate(year.anio), value }
      })
      .filter((point): point is { date: string; value: number } => point != null),
  }))

  const creditRows = ejecucion.data?.serie ?? []
  const scaleCredit = (row: PresupuestoEjecucionPunto, value: number) => {
    if (creditUnidad === 'nominal') return value
    return toConstantPesos(value, row.cerPromedioAnio, cerRef)
  }
  const creditPoints = (pick: (row: PresupuestoEjecucionPunto) => number) =>
    creditRows
      .map((row) => {
        const value = scaleCredit(row, pick(row))
        return value == null ? null : { date: yearDate(row.anio), value }
      })
      .filter((point): point is { date: string; value: number } => point != null)
  const creditSeries =
    creditVista === 'ejecucion'
      ? [
          {
            id: 'ejecucionPct',
            name: '% de ejecución',
            type: 'line' as const,
            data: creditRows
              .map((row) => {
                const value = ejecucionPct(row.creditoDevengado, row.creditoVigente)
                return value == null ? null : { date: yearDate(row.anio), value }
              })
              .filter((point): point is { date: string; value: number } => point != null),
          },
        ]
      : [
          {
            id: 'presupuestado',
            name: 'Presupuestado',
            type: 'line' as const,
            data: creditPoints((row) => row.creditoPresupuestado),
          },
          {
            id: 'vigente',
            name: 'Vigente',
            type: 'line' as const,
            data: creditPoints((row) => row.creditoVigente),
          },
          {
            id: 'devengado',
            name: 'Devengado',
            type: 'bar' as const,
            data: creditPoints((row) => row.creditoDevengado),
          },
        ]

  const resultadoRows = (ejecucion.data?.serie ?? []).filter((row) => !row.parcial)
  const toReal = (row: PresupuestoEjecucionPunto, value: number) =>
    toConstantPesos(value, row.cerPromedioAnio, cerRef)
  const resultadoSeries = [
    {
      id: 'recursos',
      name: 'Recursos percibidos',
      type: 'line' as const,
      data: resultadoRows
        .map((row) => {
          const value = toReal(row, row.recursosPercibidos)
          return value == null ? null : { date: yearDate(row.anio), value }
        })
        .filter((point): point is { date: string; value: number } => point != null),
    },
    {
      id: 'gasto',
      name: 'Gasto devengado',
      type: 'line' as const,
      data: resultadoRows
        .map((row) => {
          const value = toReal(row, row.creditoDevengado)
          return value == null ? null : { date: yearDate(row.anio), value }
        })
        .filter((point): point is { date: string; value: number } => point != null),
    },
    {
      id: 'resultado',
      name: 'Resultado',
      type: 'bar' as const,
      data: resultadoRows
        .map((row) => {
          const recursos = toReal(row, row.recursosPercibidos)
          const gasto = toReal(row, row.creditoDevengado)
          if (recursos == null || gasto == null) return null
          return { date: yearDate(row.anio), value: recursos - gasto }
        })
        .filter((point): point is { date: string; value: number } => point != null),
    },
  ]

  const selectedFinalidad = selectedFinalidadYear?.finalidades.find(
    (item) => item.id === selectedFinalidadId,
  )
  const funcionMax = Math.max(
    0,
    ...(selectedFinalidad?.funciones.map((item) => item.devengado) ?? [0]),
  )

  const ejecucionRows = useMemo(
    () => [...(ejecucion.data?.serie ?? [])].reverse(),
    [ejecucion.data],
  )

  const ejecucionColumns = useMemo<ColumnDef<PresupuestoEjecucionPunto>[]>(
    () => [
      { accessorKey: 'anio', header: 'Año' },
      {
        accessorKey: 'creditoPresupuestado',
        header: 'Presupuestado',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPresupuestoMillones(getValue<number>()),
      },
      {
        accessorKey: 'creditoVigente',
        header: 'Vigente',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPresupuestoMillones(getValue<number>()),
      },
      {
        accessorKey: 'creditoDevengado',
        header: 'Devengado',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPresupuestoMillones(getValue<number>()),
      },
      {
        accessorKey: 'recursosPercibidos',
        header: 'Recursos',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPresupuestoMillones(getValue<number>()),
      },
      {
        accessorKey: 'devengadoPctPib',
        header: '% PIB',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const value = getValue<number | null>()
          return value == null ? '—' : formatShare(value)
        },
      },
    ],
    [],
  )

  const finalidadHistorial = useMemo(() => {
    const rows: Array<{
      anio: number
      finalidad: string
      funcion: string
      devengado: number
    }> = []
    for (const year of finalidad.data?.serie ?? []) {
      for (const item of year.finalidades) {
        for (const funcion of item.funciones) {
          rows.push({
            anio: year.anio,
            finalidad: item.nombre,
            funcion: funcion.nombre,
            devengado: funcion.devengado,
          })
        }
      }
    }
    return rows.reverse()
  }, [finalidad.data])

  const finalidadColumns = useMemo<
    ColumnDef<{ anio: number; finalidad: string; funcion: string; devengado: number }>[]
  >(
    () => [
      { accessorKey: 'anio', header: 'Año' },
      { accessorKey: 'finalidad', header: 'Finalidad' },
      { accessorKey: 'funcion', header: 'Función' },
      {
        accessorKey: 'devengado',
        header: 'Devengado',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPresupuestoMillones(getValue<number>()),
      },
    ],
    [],
  )

  const loading = ejecucion.isLoading || finalidad.isLoading
  const error =
    ejecucion.isError || finalidad.isError
      ? 'No se pudo cargar el presupuesto nacional'
      : null

  const csvRows = ejecucionRows.map((row) => ({
    anio: row.anio,
    creditoPresupuestado: row.creditoPresupuestado,
    creditoVigente: row.creditoVigente,
    creditoDevengado: row.creditoDevengado,
    creditoPagado: row.creditoPagado,
    recursosPercibidos: row.recursosPercibidos,
    pib: row.pib,
    devengadoPctPib: row.devengadoPctPib,
    cerPromedioAnio: row.cerPromedioAnio,
    parcial: row.parcial ? 'sí' : 'no',
    corte: row.corte ?? '',
  }))

  const unidadTabs = UNIDAD_TABS.map((tab) =>
    tab.id === 'constante'
      ? {
          ...tab,
          label: closedYear != null ? `Pesos constantes de ${closedYear}` : tab.label,
        }
      : tab,
  )

  const formatStacked = (value: number) => {
    if (unidad === 'constante') return formatPresupuestoMillones(value)
    return formatShare(value)
  }

  const stackedPibMax = useMemo(() => {
    if (unidad !== 'pib') return 0
    let max = 0
    for (const year of finalidad.data?.serie ?? []) {
      const total = finalidadTotal(year)
      const pib = pibMap.get(year.anio)
      if (total == null || pib == null || pib === 0) continue
      max = Math.max(max, (total / pib) * 100)
    }
    return max
  }, [unidad, finalidad.data, pibMap])

  const stackedYMax =
    unidad === 'share'
      ? 100
      : unidad === 'pib'
        ? stackedPercentAxisMax(stackedPibMax)
        : undefined
  const stackedYMin = unidad === 'share' || unidad === 'pib' ? 0 : undefined

  const creditTabs = CREDIT_UNIDAD_TABS.map((tab) =>
    tab.id === 'constante'
      ? {
          ...tab,
          label: closedYear != null ? `Pesos constantes de ${closedYear}` : tab.label,
        }
      : tab,
  )

  const formatCredit = (value: number) =>
    creditVista === 'ejecucion' ? formatShare(value) : formatPresupuestoMillones(value)

  const creditDescription =
    creditVista === 'ejecucion'
      ? '% de ejecución = devengado / vigente'
      : creditUnidad === 'constante'
        ? `Crédito presupuestado, vigente y devengado · ${
            closedYear != null ? `pesos constantes de ${closedYear}` : 'pesos constantes'
          }`
        : 'Crédito presupuestado, vigente y devengado · pesos nominales'

  return (
    <DetailPageShell
      title="Presupuesto nacional"
      description="¿En qué gasta el Estado? Ejecución del presupuesto de la administración nacional."
      meta={{
        agency: 'ArgentinaDatos',
        url: PRESUPUESTO_SOURCES.ejecucion.url,
        frequency: 'Anual',
        unit: 'millones de pesos',
        lastDataDate: ejecucion.data?.actualizado ?? null,
      }}
      csvFilename="presupuesto-nacional.csv"
      csvRows={csvRows}
      chartLoading={loading}
      chartError={error}
      chartEmpty={!loading && !error && stackedSeries.every((s) => s.data.length === 0)}
      historialTitle="Ejecución anual"
      historial={
        <HistorialTable
          data={ejecucionRows}
          columns={ejecucionColumns}
          initialSorting={[{ id: 'anio', desc: true }]}
        />
      }
      kpis={
        <DashboardGrid>
          <DashboardRow height={KPI_ROW_HEIGHT}>
            <DashboardCell span={3}>
              <MetricCard
                label="Devengado último cerrado"
                panelKey="devengado-ultimo-cerrado"
                value={closed?.creditoDevengado ?? 0}
                format="presupuestoMillones"
                footer={
                  closed?.devengadoPctPib != null
                    ? `${formatShare(closed.devengadoPctPib)} del PIB`
                    : 'Último año cerrado'
                }
                sources={SOURCE_BADGES}
              />
            </DashboardCell>
            <DashboardCell span={3}>
              <MetricCard
                label="Variación real"
                panelKey="variacion-real-devengado"
                value={realVar != null ? realVar * 100 : 0}
                format="number"
                unit=" %"
                footer={
                  previous && closed
                    ? `vs ${previous.anio} · CER promedio`
                    : 'Respecto del año anterior'
                }
                sources={SOURCE_BADGES}
              />
            </DashboardCell>
            <DashboardCell span={3}>
              <MetricCard
                label="Servicios sociales"
                panelKey="share-servicios-sociales"
                value={shares.serviciosSociales ?? 0}
                format="number"
                unit="%"
                footer={
                  shares.seguridadSocial != null
                    ? `Seguridad social ${formatShare(shares.seguridadSocial)}`
                    : `Participación ${closedYear ?? ''}`
                }
                sources={[PRESUPUESTO_SOURCES.finalidad]}
              />
            </DashboardCell>
            <DashboardCell span={3}>
              <MetricCard
                label="Año parcial"
                panelKey="devengado-parcial"
                value={partial?.creditoDevengado ?? 0}
                format="presupuestoMillones"
                footer={corteNote(partial?.parcial, partial?.corte) ?? 'Año en curso'}
                sources={SOURCE_BADGES}
              />
            </DashboardCell>
          </DashboardRow>
        </DashboardGrid>
      }
      chart={
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <SegmentedTabs
              tabs={unidadTabs}
              value={unidad}
              onChange={(id) => setUnidad(id as UnidadFinalidad)}
              aria-label="Unidad del gasto por finalidad"
            />
            <p className="text-muted-foreground font-mono text-[10px]">
              {finalidadUnidadLabel(unidad, closedYear)}
              {unidad === 'constante' ? ` · ${PRESUPUESTO_MILLONES_NOTE}` : ''} · clic en
              una finalidad
            </p>
          </div>
          <TimeSeriesChart
            series={stackedSeries}
            height={320}
            xAxisYearLabels
            unionDates
            yMin={stackedYMin}
            yMax={stackedYMax}
            formatValue={formatStacked}
            yAxisFormatter={formatStacked}
            onSeriesClick={(seriesId, date) => {
              const id = Number(seriesId)
              if (Number.isFinite(id)) setSelectedFinalidadId(id)
              const year = Number(date.slice(0, 4))
              if (Number.isFinite(year)) setSelectedYearOverride(year)
            }}
          />
        </div>
      }
      afterChart={
        <div className="space-y-3">
          <DashboardPanel
            title="Funciones de la finalidad"
            description={`${selectedFinalidad?.nombre ?? 'Finalidad'} · ${selectedYear ?? '—'}`}
            panelKey="funciones-finalidad"
            sources={[PRESUPUESTO_SOURCES.finalidad]}
            updatedAt={finalidad.data?.actualizado}
            loading={finalidad.isLoading}
            error={finalidad.isError ? 'No se pudo cargar la serie por finalidad' : null}
            empty={!finalidad.isLoading && !selectedFinalidad}
            actions={
              <HistorialDialog
                title="Gasto por finalidad y función"
                csvFilename="presupuesto-finalidad.csv"
                csvRows={finalidadHistorial}
                sources={[PRESUPUESTO_SOURCES.finalidad]}
                updatedAt={finalidad.data?.actualizado}
              >
                <HistorialTable
                  data={finalidadHistorial}
                  columns={finalidadColumns}
                  initialSorting={[{ id: 'anio', desc: true }]}
                />
              </HistorialDialog>
            }
          >
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1">
                {(selectedFinalidadYear?.finalidades ?? []).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedFinalidadId(item.id)}
                    className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] ${
                      item.id === selectedFinalidadId
                        ? 'border-foreground bg-muted'
                        : 'border-border text-muted-foreground'
                    }`}
                  >
                    {item.nombre}
                  </button>
                ))}
              </div>
              <label className="text-muted-foreground flex items-center gap-2 font-mono text-[10px] uppercase">
                Año
                <select
                  className="border-border bg-background text-foreground h-7 rounded-sm border px-1.5 font-mono text-[11px]"
                  value={selectedYear ?? ''}
                  onChange={(event) =>
                    setSelectedYearOverride(Number(event.target.value))
                  }
                >
                  {(finalidad.data?.serie ?? []).map((year: PresupuestoFinalidadAnio) => (
                    <option key={year.anio} value={year.anio}>
                      {year.anio}
                      {year.parcial ? ' (parcial)' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <ul className="space-y-1.5">
                {(selectedFinalidad?.funciones ?? []).map((funcion) => {
                  const width =
                    funcionMax > 0
                      ? Math.max(2, (funcion.devengado / funcionMax) * 100)
                      : 0
                  return (
                    <li key={funcion.id} className="space-y-0.5">
                      <div className="flex items-baseline justify-between gap-2 font-mono text-[11px]">
                        <span>{funcion.nombre}</span>
                        <span className="tabular-nums">
                          {formatPresupuestoMillones(funcion.devengado)}
                        </span>
                      </div>
                      <div className="bg-muted h-1.5 overflow-hidden rounded-sm">
                        <div
                          className="bg-foreground/70 h-full"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
              {selectedFinalidadYear?.parcial ? (
                <p className="text-muted-foreground font-mono text-[10px]">
                  {corteNote(true, selectedFinalidadYear.corte)}
                </p>
              ) : null}
            </div>
          </DashboardPanel>

          <DashboardPanel
            title="Presupuesto y ejecución"
            description={creditDescription}
            panelKey="presupuesto-vs-ejecucion"
            sources={SOURCE_BADGES}
            updatedAt={ejecucion.data?.actualizado}
            loading={ejecucion.isLoading}
            error={ejecucion.isError ? 'No se pudo cargar la ejecución' : null}
            empty={!ejecucion.isLoading && (ejecucion.data?.serie.length ?? 0) === 0}
            actions={
              <HistorialDialog
                title="Ejecución anual"
                csvFilename="presupuesto-nacional.csv"
                csvRows={csvRows}
                sources={SOURCE_BADGES}
                updatedAt={ejecucion.data?.actualizado}
              >
                <HistorialTable
                  data={ejecucionRows}
                  columns={ejecucionColumns}
                  initialSorting={[{ id: 'anio', desc: true }]}
                />
              </HistorialDialog>
            }
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
              {creditVista === 'montos' ? (
                <SegmentedTabs
                  tabs={creditTabs}
                  value={creditUnidad}
                  onChange={(id) => setCreditUnidad(id as CreditUnidad)}
                  aria-label="Unidad de presupuesto y ejecución"
                />
              ) : (
                <span />
              )}
              <SegmentedTabs
                tabs={CREDIT_VISTA_TABS}
                value={creditVista}
                onChange={(id) => setCreditVista(id as CreditVista)}
                aria-label="Vista de presupuesto y ejecución"
              />
            </div>
            <TimeSeriesChart
              series={creditSeries}
              height={260}
              xAxisYearLabels
              yMin={creditVista === 'ejecucion' ? 0 : undefined}
              yMax={creditVista === 'ejecucion' ? 100 : undefined}
              formatValue={formatCredit}
              yAxisFormatter={formatCredit}
            />
            {creditVista === 'montos' ? (
              <p className="text-muted-foreground mt-2 font-mono text-[10px]">
                {PRESUPUESTO_MILLONES_NOTE}
                {creditUnidad === 'constante'
                  ? ' Deflactado con el CER promedio de cada año.'
                  : ''}
              </p>
            ) : null}
          </DashboardPanel>

          <DashboardPanel
            title="Recursos y gasto"
            description={`Pesos constantes de ${closedYear ?? '—'} · años cerrados · ${PRESUPUESTO_MILLONES_NOTE}`}
            panelKey="recursos-vs-gasto"
            sources={SOURCE_BADGES}
            updatedAt={ejecucion.data?.actualizado}
            loading={ejecucion.isLoading}
            error={ejecucion.isError ? 'No se pudo cargar la ejecución' : null}
            empty={!ejecucion.isLoading && resultadoSeries[0]!.data.length === 0}
          >
            <TimeSeriesChart
              series={resultadoSeries}
              height={260}
              xAxisYearLabels
              formatValue={formatPresupuestoMillones}
            />
            <p className="text-muted-foreground mt-2 font-mono text-[10px]">
              El resultado es recursos percibidos menos gasto devengado, deflactado con el
              CER promedio de cada año.
            </p>
          </DashboardPanel>
        </div>
      }
      extra={
        <p className="text-muted-foreground font-mono text-[10px]">
          Fuente: ArgentinaDatos · Ministerio de Economía – Presupuesto Abierto (DGSIAF) ·
          INDEC – Población · BCRA – CER.
          {ejecucion.data?.actualizado
            ? ` Actualizado: ${formatDate(ejecucion.data.actualizado)}.`
            : ''}
          {ejecucion.data?.nota ? ` ${ejecucion.data.nota}` : ''}
          {partial
            ? ` ${partial.anio}: ${corteNote(true, partial.corte) ?? 'año parcial'}.`
            : ''}
          {` Montos en millones de pesos, salvo porcentajes. ${PRESUPUESTO_MILLONES_NOTE}`}
        </p>
      }
    />
  )
}
