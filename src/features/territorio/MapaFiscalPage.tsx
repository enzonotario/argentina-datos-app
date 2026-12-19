import { useMemo, useState } from 'react'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialDialog } from '@/components/panels/HistorialDialog'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { EjecucionDetalleSheet } from '@/features/territorio/components/EjecucionDetalleSheet'
import { TerritorioSubNav } from '@/features/territorio/components/TerritorioSubNav'
import {
  CATEGORIA_OPTIONS,
  MEDIDAS_POR_CATEGORIA,
  cerByYear,
  defaultMedida,
  findProvincia,
  formatFiscalValue,
  isPercentMeasure,
  isResultMeasure,
  latestClosedYear,
  medidaLabel,
  provinceShortName,
  trimestreNote,
  unidadLabel,
  valuesByProvinceId,
  yearHasPopulation,
} from '@/features/territorio/lib/ejecucion-provincial'
import {
  useEjecucionIndex,
  useEjecucionSerie,
  useEjecucionYears,
} from '@/hooks/territorio/useEjecucionProvincial'
import { formatDate } from '@/lib/format'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { EJECUCION_SOURCES } from '@/services/ejecucion-provincial'
import type {
  CategoriaFiscal,
  EjecucionProvinciaYear,
  MedidaFiscal,
  UnidadCuenta,
} from '@/types/ejecucion-provincial'
import type { ColumnDef } from '@tanstack/react-table'

const SOURCE_BADGES = [
  { name: 'ArgentinaDatos', url: EJECUCION_SOURCES.index.url },
]

function nativeSelectClass() {
  return 'border-border bg-background text-foreground h-7 max-w-full rounded-sm border px-1.5 font-mono text-[11px]'
}

interface RankingRow {
  id: string
  nombre: string
  value: number | null
}

export function MapaFiscalPage() {
  const indexQuery = useEjecucionIndex()
  const anios = indexQuery.data?.anios ?? []
  const yearQueries = useEjecucionYears(anios)

  const loadedYears = useMemo(
    () =>
      yearQueries
        .map((query) => query.data)
        .filter((year): year is NonNullable<typeof year> => year != null),
    [yearQueries],
  )

  const yearsLoading =
    indexQuery.isLoading || yearQueries.some((query) => query.isLoading)
  const yearsError =
    indexQuery.isError || yearQueries.some((query) => query.isError)

  const closedYear = latestClosedYear(loadedYears)
  const lastAnio = anios[anios.length - 1] ?? null

  const [anioOverride, setAnioOverride] = useState<number | null>(null)
  const [unidad, setUnidad] = useState<UnidadCuenta>('nominal')
  const [categoria, setCategoria] = useState<CategoriaFiscal>('resultado')
  const [medida, setMedida] = useState<MedidaFiscal>('resultadoFinanciero')
  const [showLabels, setShowLabels] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  const anio = anioOverride ?? closedYear ?? lastAnio
  const year = loadedYears.find((item) => item.anio === anio)
  const cerMap = useMemo(() => cerByYear(loadedYears), [loadedYears])
  const cerRef = closedYear != null ? (cerMap.get(closedYear) ?? null) : null
  const populationAvailable = yearHasPopulation(year)
  const percentMeasure = isPercentMeasure(medida)
  const effectiveUnidad: UnidadCuenta = percentMeasure
    ? 'nominal'
    : unidad === 'perCapita' && !populationAvailable
      ? 'nominal'
      : unidad

  const values = valuesByProvinceId(year, medida, effectiveUnidad, cerRef)

  const ranking: RankingRow[] = year
    ? year.provincias
        .map((row) => ({
          id: row.id,
          nombre: row.nombre,
          value: values[row.id] ?? null,
        }))
        .sort(
          (a, b) =>
            (b.value ?? Number.NEGATIVE_INFINITY) -
            (a.value ?? Number.NEGATIVE_INFINITY),
        )
    : []

  const finiteRanking = ranking
    .map((row) => row.value)
    .filter((value): value is number => value != null && Number.isFinite(value))
  const maxAbs =
    finiteRanking.length === 0
      ? 1
      : Math.max(...finiteRanking.map((value) => Math.abs(value)), 1e-9)

  const labelNames = useMemo(() => {
    const map: Record<string, string> = {}
    for (const row of indexQuery.data?.provincias ?? []) {
      map[row.id] = provinceShortName(row.id, row.nombre)
    }
    return map
  }, [indexQuery.data])

  const serieQuery = useEjecucionSerie(selectedId)
  const selected = selectedId ? findProvincia(year, selectedId) : undefined
  const selectedName =
    selected?.nombre ??
    indexQuery.data?.provincias.find((row) => row.id === selectedId)?.nombre ??
    selectedId ??
    ''

  const partial = trimestreNote(year?.trimestre)
  const loading = yearsLoading
  const error = yearsError ? 'No se pudo cargar la ejecución provincial' : null

  const minYear = anios[0]
  const maxYear = anios[anios.length - 1]

  const historialColumns = useMemo<ColumnDef<EjecucionProvinciaYear>[]>(
    () => [
      { accessorKey: 'nombre', header: 'Provincia' },
      {
        accessorKey: 'ingresosTotales',
        header: 'Ingresos',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatFiscalValue(getValue<number | null>(), 'ingresosTotales', 'nominal'),
      },
      {
        accessorKey: 'gastosTotales',
        header: 'Gastos',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatFiscalValue(getValue<number | null>(), 'gastosTotales', 'nominal'),
      },
      {
        accessorKey: 'resultadoFinanciero',
        header: 'Resultado financiero',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatFiscalValue(
            getValue<number | null>(),
            'resultadoFinanciero',
            'nominal',
          ),
      },
    ],
    [],
  )

  function selectProvince(id: string) {
    setSelectedId(id)
    setDetailOpen(true)
  }

  function onCategoriaChange(next: CategoriaFiscal) {
    setCategoria(next)
    setMedida(defaultMedida(next))
  }

  const palette = isResultMeasure(medida) ? 'deficitSurplus' : 'blues'
  const resultLegend = isResultMeasure(medida)

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            Mapa fiscal provincial
          </h1>
          <p className="text-muted-foreground text-xs">
            Ejecución presupuestaria de las provincias · Secretaría de Hacienda
          </p>
        </div>
        <TerritorioSubNav />
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside
          className="border-border bg-panel space-y-3 self-start rounded-sm border p-3"
          {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
        >
          <label className="text-muted-foreground flex flex-col gap-1 font-mono text-[10px] uppercase">
            Unidad de cuenta
            <select
              className={nativeSelectClass()}
              value={effectiveUnidad}
              disabled={percentMeasure}
              onChange={(e) => setUnidad(e.target.value as UnidadCuenta)}
            >
              <option value="nominal">Pesos nominales</option>
              <option value="constante">
                {unidadLabel('constante', closedYear)}
              </option>
              <option value="perCapita" disabled={!populationAvailable}>
                Pesos por habitante
              </option>
            </select>
          </label>
          {!populationAvailable && anio != null ? (
            <p className="text-muted-foreground font-mono text-[10px]">
              La población provincial no está disponible para {anio}. Los pesos
              por habitante se pueden usar desde 2010.
            </p>
          ) : null}
          {percentMeasure ? (
            <p className="text-muted-foreground font-mono text-[10px]">
              El porcentaje de ingresos totales no depende de la unidad de
              cuenta.
            </p>
          ) : null}

          <label className="text-muted-foreground flex flex-col gap-1 font-mono text-[10px] uppercase">
            Año {anio ?? '—'}
            <input
              type="range"
              min={minYear ?? 2005}
              max={maxYear ?? 2026}
              step={1}
              value={anio ?? maxYear ?? 2026}
              disabled={anios.length === 0}
              onChange={(e) => setAnioOverride(Number(e.target.value))}
              className="accent-foreground h-7 w-full"
            />
          </label>
          {partial ? (
            <p className="text-muted-foreground font-mono text-[10px]">
              {partial}
            </p>
          ) : null}

          <label className="text-muted-foreground flex flex-col gap-1 font-mono text-[10px] uppercase">
            Categoría
            <select
              className={nativeSelectClass()}
              value={categoria}
              onChange={(e) =>
                onCategoriaChange(e.target.value as CategoriaFiscal)
              }
            >
              {CATEGORIA_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-muted-foreground flex flex-col gap-1 font-mono text-[10px] uppercase">
            Medida
            <select
              className={nativeSelectClass()}
              value={medida}
              onChange={(e) => setMedida(e.target.value as MedidaFiscal)}
            >
              {MEDIDAS_POR_CATEGORIA[categoria].map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="text-muted-foreground flex items-center gap-2 font-mono text-[10px] uppercase">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
              className="accent-foreground size-3.5"
            />
            Mostrar etiquetas
          </label>
        </aside>

        <div className="min-w-0 space-y-3">
          <DashboardPanel
            className="h-auto"
            title="Mapa fiscal provincial"
            description={`${anio ?? '—'} · ${medidaLabel(medida)} · ${
              percentMeasure
                ? '% de ingresos totales'
                : unidadLabel(effectiveUnidad, closedYear)
            }`}
            panelKey="mapa-fiscal-provincial"
            sources={SOURCE_BADGES}
            updatedAt={indexQuery.data?.actualizado}
            loading={loading}
            error={error}
            empty={!loading && !error && !year}
            contentClassName="min-h-0 p-0"
            actions={
              year ? (
                <HistorialDialog
                  title={`Ejecución ${year.anio}`}
                  triggerLabel="Datos"
                  csvFilename={`ejecucion-provincial-${year.anio}.csv`}
                  csvRows={year.provincias.map((row) => ({
                    id: row.id,
                    nombre: row.nombre,
                    poblacion: row.poblacion,
                    ingresosTotales: row.ingresosTotales,
                    gastosTotales: row.gastosTotales,
                    resultadoFinanciero: row.resultadoFinanciero,
                    resultadoPrimario: row.resultadoPrimario,
                    resultadoEconomico: row.resultadoEconomico,
                  }))}
                  sources={SOURCE_BADGES}
                  updatedAt={indexQuery.data?.actualizado}
                >
                  <HistorialTable
                    data={year.provincias}
                    columns={historialColumns}
                    initialSorting={[{ id: 'nombre', desc: false }]}
                  />
                </HistorialDialog>
              ) : null
            }
          >
            <ChoroplethMap
              level="provincias"
              values={values}
              scale="linear"
              legend="continuous"
              palette={palette}
              centerZero={resultLegend}
              valueFormatter={(value) =>
                formatFiscalValue(value, medida, effectiveUnidad)
              }
              selectedId={selectedId}
              onSelect={selectProvince}
              height={520}
              showLabels={showLabels}
              labelNames={labelNames}
              tooltipExtra={(ctx) => [`ID ${ctx.id}`]}
            />
          </DashboardPanel>

          <DashboardPanel
            className="h-auto"
            title="Ranking provincial"
            description={`${anio ?? '—'} · ${medidaLabel(medida)}`}
            panelKey="ranking-fiscal-provincial"
            sources={SOURCE_BADGES}
            updatedAt={indexQuery.data?.actualizado}
            loading={loading}
            error={error}
            empty={!loading && !error && ranking.length === 0}
          >
            <ul className="max-h-72 space-y-1 overflow-auto">
              {ranking.map((row) => {
                const width =
                  row.value == null
                    ? 0
                    : Math.max(4, (Math.abs(row.value) / maxAbs) * 100)
                const negative = (row.value ?? 0) < 0
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      onClick={() => selectProvince(row.id)}
                      className="hover:bg-muted/40 flex w-full items-center gap-2 rounded-sm px-1 py-0.5 text-left"
                    >
                      <span className="w-24 shrink-0 truncate font-mono text-[10px]">
                        {provinceShortName(row.id, row.nombre)}
                      </span>
                      <span className="bg-muted relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-sm">
                        <span
                          className={
                            negative
                              ? 'bg-destructive absolute inset-y-0 left-0'
                              : 'bg-foreground/70 absolute inset-y-0 left-0'
                          }
                          style={{ width: `${width}%` }}
                        />
                      </span>
                      <span className="w-28 shrink-0 text-right font-mono text-[10px] tabular-nums">
                        {formatFiscalValue(row.value, medida, effectiveUnidad)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </DashboardPanel>
        </div>
      </div>

      <p className="text-muted-foreground font-mono text-[10px]">
        Fuente: ArgentinaDatos · Secretaría de Hacienda – Ejecución
        presupuestaria provincial (APNF) · INDEC – Población · BCRA – CER.
        {indexQuery.data?.actualizado
          ? ` Actualizado: ${formatDate(indexQuery.data.actualizado)}.`
          : ''}
        {partial ? ` ${anio}: ${partial}.` : ''}
      </p>

      <EjecucionDetalleSheet
        open={detailOpen && selectedId != null}
        onOpenChange={setDetailOpen}
        unitId={selectedId}
        unitName={selectedName}
        anio={anio}
        trimestre={year?.trimestre ?? null}
        snapshot={selected ?? null}
        serie={serieQuery.data}
        serieLoading={serieQuery.isLoading}
        serieError={serieQuery.isError}
        medida={medida}
        unidad={effectiveUnidad}
        cerYear={year?.cerPromedioAnio ?? null}
        cerRef={cerRef}
        cerMap={cerMap}
      />
    </div>
  )
}
