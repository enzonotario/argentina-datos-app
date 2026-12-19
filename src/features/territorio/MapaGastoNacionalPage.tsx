import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import {
  MapControlField,
  MapControls,
  MapExplorerLayout,
  MapKpi,
  MapLegendNote,
  MapRanking,
  MapSelect,
  MapYearSlider,
  useMapSelection,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialDialog } from '@/components/panels/HistorialDialog'
import { HistorialTable } from '@/components/tables/HistorialTable'
import {
  convertGastoValue,
  corteNote,
  findProvincia,
  formatPresupuestoMillones,
  formatPresupuestoValue,
  isPercentMedida,
  latestClosedYearFromList,
  medidaLabel,
  PRESUPUESTO_MILLONES_NOTE,
  provinceShortName,
  unidadLabel,
  valuesByProvinceId,
  yearHasPopulation,
} from '@/features/gobierno/lib/presupuesto'
import { GastoNacionalDetalleSheet } from '@/features/territorio/components/GastoNacionalDetalleSheet'
import { TerritorioSubNav } from '@/features/territorio/components/TerritorioSubNav'
import {
  usePresupuestoProvinciaSerie,
  usePresupuestoProvinciasIndex,
  usePresupuestoProvinciasYears,
} from '@/hooks/territorio'
import { formatDate } from '@/lib/format'
import { PRESUPUESTO_SOURCES } from '@/services/presupuesto'
import type {
  MedidaGastoNacional,
  PresupuestoOtroYearRow,
  PresupuestoProvinciaYearRow,
  UnidadPresupuesto,
} from '@/types/presupuesto'

const SOURCE_BADGES = [
  { name: 'ArgentinaDatos', url: PRESUPUESTO_SOURCES.provincias.url },
]

const OTROS_ORDER = [
  'Interprovincial',
  'Nacional',
  'No clasificado',
  'Binacional',
  'Exterior',
]

const MEDIDA_OPTIONS: { id: MedidaGastoNacional; label: string }[] = [
  { id: 'devengado', label: 'Devengado' },
  { id: 'vigente', label: 'Vigente' },
  { id: 'presupuestado', label: 'Presupuestado' },
  { id: 'ejecucionPct', label: '% de ejecución' },
]

interface RankingRow {
  id: string
  label: string
  value: number | null
}

export function MapaGastoNacionalPage() {
  const indexQuery = usePresupuestoProvinciasIndex()
  const anios = indexQuery.data?.anios ?? []
  const yearQueries = usePresupuestoProvinciasYears(anios)
  const selection = useMapSelection()

  const loadedYears = useMemo(
    () =>
      yearQueries
        .map((query) => query.data)
        .filter((year): year is NonNullable<typeof year> => year != null),
    [yearQueries],
  )

  const yearsLoading =
    indexQuery.isLoading || yearQueries.some((query) => query.isLoading)
  const yearsError = indexQuery.isError || yearQueries.some((query) => query.isError)

  const closedYear = latestClosedYearFromList(loadedYears)
  const lastAnio = anios[anios.length - 1] ?? null

  const [anioOverride, setAnioOverride] = useState<number | null>(null)
  const [unidad, setUnidad] = useState<UnidadPresupuesto>('nominal')
  const [medida, setMedida] = useState<MedidaGastoNacional>('devengado')

  const anio = anioOverride ?? closedYear ?? lastAnio
  const year = loadedYears.find((item) => item.anio === anio)
  const cerRef =
    closedYear != null
      ? (loadedYears.find((item) => item.anio === closedYear)?.cerPromedioAnio ?? null)
      : null
  const populationAvailable = yearHasPopulation(year)
  const percentMeasure = isPercentMedida(medida)
  const effectiveUnidad: UnidadPresupuesto = percentMeasure
    ? 'nominal'
    : unidad === 'perCapita' && !populationAvailable
      ? 'nominal'
      : unidad

  const values = valuesByProvinceId(year, medida, effectiveUnidad, cerRef)

  const ranking: RankingRow[] = year
    ? year.provincias
        .map((row) => ({
          id: row.id,
          label: provinceShortName(row.id, row.nombre),
          value: values[row.id] ?? null,
        }))
        .sort(
          (a, b) =>
            (b.value ?? Number.NEGATIVE_INFINITY) - (a.value ?? Number.NEGATIVE_INFINITY),
        )
    : []

  const labelNames = useMemo(() => {
    const map: Record<string, string> = {}
    for (const row of indexQuery.data?.provincias ?? []) {
      map[row.id] = provinceShortName(row.id, row.nombre)
    }
    return map
  }, [indexQuery.data])

  const serieQuery = usePresupuestoProvinciaSerie(selection.selectedId)
  const selected = selection.selectedId
    ? findProvincia(year, selection.selectedId)
    : undefined
  const selectedName =
    selected?.nombre ??
    indexQuery.data?.provincias.find((row) => row.id === selection.selectedId)?.nombre ??
    selection.selectedId ??
    ''

  const partial = corteNote(year?.parcial, year?.corte)
  const loading = yearsLoading
  const error = yearsError ? 'No se pudo cargar el gasto nacional por provincia' : null

  const minYear = anios[0]
  const maxYear = anios[anios.length - 1]

  const historialColumns = useMemo<ColumnDef<PresupuestoProvinciaYearRow>[]>(
    () => [
      { accessorKey: 'nombre', header: 'Provincia' },
      {
        accessorKey: 'devengado',
        header: 'Devengado',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPresupuestoMillones(getValue<number>()),
      },
      {
        accessorKey: 'vigente',
        header: 'Vigente',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPresupuestoMillones(getValue<number>()),
      },
      {
        accessorKey: 'presupuestado',
        header: 'Presupuestado',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPresupuestoMillones(getValue<number>()),
      },
    ],
    [],
  )

  const top = ranking.find((row) => row.value != null)
  const bottom = [...ranking].reverse().find((row) => row.value != null)
  const formatRank = (value: number | null) =>
    formatPresupuestoValue(value, medida, effectiveUnidad)

  const featuredOtros = [...(year?.otros ?? [])]
    .filter((row) => {
      if (row.nombre === 'Exterior') return row.devengado !== 0 || row.vigente !== 0
      return true
    })
    .sort((a, b) => {
      const ai = OTROS_ORDER.indexOf(a.nombre)
      const bi = OTROS_ORDER.indexOf(b.nombre)
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
    })

  function otroValue(row: PresupuestoOtroYearRow): string {
    const value = convertGastoValue(
      row,
      medida,
      percentMeasure
        ? 'nominal'
        : effectiveUnidad === 'perCapita'
          ? 'nominal'
          : effectiveUnidad,
      year?.cerPromedioAnio,
      cerRef,
    )
    return formatPresupuestoValue(
      value,
      medida,
      percentMeasure || effectiveUnidad === 'perCapita' ? 'nominal' : effectiveUnidad,
    )
  }

  return (
    <MapExplorerLayout
      header={
        <div className="flex flex-col-reverse gap-3">
          <div>
            <h1 className="text-sm font-semibold tracking-tight">
              Mapa del gasto nacional
            </h1>
            <p className="text-muted-foreground text-xs">
              Gasto de la administración nacional clasificado por provincia · Presupuesto
              Abierto
            </p>
          </div>
          <TerritorioSubNav />
        </div>
      }
      controls={
        <MapControls>
          <MapControlField
            label="Unidad de cuenta"
            hint={
              !populationAvailable && anio != null
                ? `La población provincial no está disponible para ${anio}. Los pesos por habitante se pueden usar desde 2010.`
                : percentMeasure
                  ? 'El porcentaje de ejecución no depende de la unidad de cuenta.'
                  : undefined
            }
          >
            <MapSelect
              value={effectiveUnidad}
              disabled={percentMeasure}
              onChange={(e) => setUnidad(e.target.value as UnidadPresupuesto)}
            >
              <option value="nominal">Pesos nominales</option>
              <option value="constante">{unidadLabel('constante', closedYear)}</option>
              <option value="perCapita" disabled={!populationAvailable}>
                Pesos por habitante
              </option>
            </MapSelect>
          </MapControlField>

          <MapYearSlider
            value={anio}
            min={minYear ?? 2004}
            max={maxYear ?? 2026}
            disabled={anios.length === 0}
            onChange={setAnioOverride}
            hint={partial}
          />

          <MapControlField label="Medida">
            <MapSelect
              value={medida}
              onChange={(e) => setMedida(e.target.value as MedidaGastoNacional)}
            >
              {MEDIDA_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </MapSelect>
          </MapControlField>
        </MapControls>
      }
      summary={
        <>
          <MapKpi
            label="Mayor valor"
            displayValue={top ? formatRank(top.value) : undefined}
            footer={top?.label}
            loading={loading}
            sources={SOURCE_BADGES}
            panelKey="mayor-valor-gasto-nacional"
          />
          <MapKpi
            label="Menor valor"
            displayValue={bottom ? formatRank(bottom.value) : undefined}
            footer={bottom?.label}
            loading={loading}
            sources={SOURCE_BADGES}
            panelKey="menor-valor-gasto-nacional"
          />
          <MapKpi
            label="Jurisdicciones"
            value={ranking.length > 0 ? ranking.length : null}
            footer={`${anio ?? '—'} · ${medidaLabel(medida)}`}
            loading={loading}
            sources={SOURCE_BADGES}
            panelKey="jurisdicciones-gasto-nacional"
          />
        </>
      }
      map={
        <DashboardPanel
          className="h-full"
          title="Mapa del gasto nacional"
          description={`${anio ?? '—'} · ${medidaLabel(medida)} · ${
            percentMeasure ? '% de ejecución' : unidadLabel(effectiveUnidad, closedYear)
          }`}
          panelKey="mapa-gasto-nacional"
          sources={SOURCE_BADGES}
          updatedAt={indexQuery.data?.actualizado}
          loading={loading}
          error={error}
          empty={!loading && !error && !year}
          contentClassName="flex min-h-0 h-full flex-col p-0"
          actions={
            year ? (
              <HistorialDialog
                title={`Gasto nacional ${year.anio}`}
                triggerLabel="Datos"
                csvFilename={`gasto-nacional-${year.anio}.csv`}
                csvRows={year.provincias.map((row) => ({
                  id: row.id,
                  nombre: row.nombre,
                  poblacion: row.poblacion,
                  presupuestado: row.presupuestado,
                  vigente: row.vigente,
                  devengado: row.devengado,
                  pagado: row.pagado,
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
          <div className="min-h-0 flex-1">
            <ChoroplethMap
              level="provincias"
              values={values}
              scale="linear"
              legend="continuous"
              palette="blues"
              robustScale
              valueFormatter={(value) =>
                formatPresupuestoValue(value, medida, effectiveUnidad)
              }
              selectedId={selection.selectedId}
              onSelect={selection.select}
              height="fill"
              showLabels
              labelNames={labelNames}
              tooltipExtra={(ctx) => [`ID ${ctx.id}`]}
            />
          </div>
        </DashboardPanel>
      }
      aside={
        <div className="flex flex-col gap-3">
          <DashboardPanel
            className="h-auto shrink-0 overflow-visible"
            title="Ranking provincial"
            description={`${anio ?? '—'} · ${medidaLabel(medida)}`}
            panelKey="ranking-gasto-nacional"
            sources={SOURCE_BADGES}
            updatedAt={indexQuery.data?.actualizado}
            loading={loading}
            error={error}
            empty={!loading && !error && ranking.length === 0}
          >
            <MapRanking
              rows={ranking}
              selectedId={selection.selectedId}
              onSelect={selection.select}
              formatValue={formatRank}
              topN={8}
              dialogTitle={`Ranking ${anio ?? ''}`.trim()}
              sources={SOURCE_BADGES}
              updatedAt={indexQuery.data?.actualizado}
            />
          </DashboardPanel>

          <DashboardPanel
            className="h-auto shrink-0 overflow-visible"
            contentClassName="overflow-visible"
            title="Fuera del mapa"
            description="Clasificaciones que no corresponden a una provincia"
            panelKey="gasto-nacional-fuera-mapa"
            sources={SOURCE_BADGES}
            updatedAt={indexQuery.data?.actualizado}
            loading={loading}
            error={error}
            empty={!loading && !error && featuredOtros.length === 0}
          >
            <ul className="space-y-2">
              {featuredOtros.map((row) => (
                <li
                  key={row.id}
                  className={`flex items-baseline justify-between gap-2 font-mono text-[11px] ${
                    ['Binacional', 'Exterior'].includes(row.nombre)
                      ? 'text-muted-foreground'
                      : ''
                  }`}
                >
                  <span>{row.nombre}</span>
                  <span className="tabular-nums">{otroValue(row)}</span>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground mt-3 font-mono text-[10px]">
              {indexQuery.data?.nota ??
                year?.nota ??
                'La Ciudad Autónoma de Buenos Aires concentra gasto de la administración central.'}
            </p>
          </DashboardPanel>
        </div>
      }
      footer={
        <MapLegendNote>
          Fuente: ArgentinaDatos · Ministerio de Economía – Presupuesto Abierto (DGSIAF) ·
          INDEC – Población · BCRA – CER.
          {!percentMeasure && effectiveUnidad !== 'perCapita'
            ? ` ${PRESUPUESTO_MILLONES_NOTE}`
            : ''}
          {indexQuery.data?.actualizado
            ? ` Actualizado: ${formatDate(indexQuery.data.actualizado)}.`
            : ''}
          {partial ? ` ${anio}: ${partial}.` : ''}
        </MapLegendNote>
      }
      detail={
        <GastoNacionalDetalleSheet
          open={selection.detailOpen}
          onOpenChange={selection.onOpenChange}
          unitId={selection.selectedId}
          unitName={selectedName}
          anio={anio}
          parcial={year?.parcial ?? false}
          corte={year?.corte}
          snapshot={selected ?? null}
          serie={serieQuery.data}
          serieLoading={serieQuery.isLoading}
          serieError={serieQuery.isError}
          medida={medida}
          unidad={effectiveUnidad}
          cerYear={year?.cerPromedioAnio ?? null}
          cerRef={cerRef}
        />
      }
    />
  )
}
