import { useMemo, useState } from 'react'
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
import { EJECUCION_SOURCES } from '@/services/ejecucion-provincial'
import type {
  CategoriaFiscal,
  EjecucionProvinciaYear,
  MedidaFiscal,
  UnidadCuenta,
} from '@/types/ejecucion-provincial'
import type { ColumnDef } from '@tanstack/react-table'

const SOURCE_BADGES = [{ name: 'ArgentinaDatos', url: EJECUCION_SOURCES.index.url }]

interface RankingRow {
  id: string
  label: string
  value: number | null
}

export function MapaFiscalPage() {
  const indexQuery = useEjecucionIndex()
  const anios = indexQuery.data?.anios ?? []
  const yearQueries = useEjecucionYears(anios)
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

  const closedYear = latestClosedYear(loadedYears)
  const lastAnio = anios[anios.length - 1] ?? null

  const [anioOverride, setAnioOverride] = useState<number | null>(null)
  const [unidad, setUnidad] = useState<UnidadCuenta>('nominal')
  const [categoria, setCategoria] = useState<CategoriaFiscal>('resultado')
  const [medida, setMedida] = useState<MedidaFiscal>('resultadoFinanciero')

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

  const serieQuery = useEjecucionSerie(selection.selectedId)
  const selected = selection.selectedId
    ? findProvincia(year, selection.selectedId)
    : undefined
  const selectedName =
    selected?.nombre ??
    indexQuery.data?.provincias.find((row) => row.id === selection.selectedId)?.nombre ??
    selection.selectedId ??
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
          formatFiscalValue(getValue<number | null>(), 'resultadoFinanciero', 'nominal'),
      },
    ],
    [],
  )

  function onCategoriaChange(next: CategoriaFiscal) {
    setCategoria(next)
    setMedida(defaultMedida(next))
  }

  const palette = isResultMeasure(medida) ? 'deficitSurplus' : 'blues'
  const resultLegend = isResultMeasure(medida)
  const top = ranking.find((row) => row.value != null)
  const bottom = [...ranking].reverse().find((row) => row.value != null)
  const formatRank = (value: number | null) =>
    formatFiscalValue(value, medida, effectiveUnidad)

  return (
    <MapExplorerLayout
      header={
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
      }
      controls={
        <MapControls>
          <MapControlField
            label="Unidad de cuenta"
            hint={
              !populationAvailable && anio != null
                ? `La población provincial no está disponible para ${anio}. Los pesos por habitante se pueden usar desde 2010.`
                : percentMeasure
                  ? 'El porcentaje de ingresos totales no depende de la unidad de cuenta.'
                  : undefined
            }
          >
            <MapSelect
              value={effectiveUnidad}
              disabled={percentMeasure}
              onChange={(e) => setUnidad(e.target.value as UnidadCuenta)}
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
            min={minYear ?? 2005}
            max={maxYear ?? 2026}
            disabled={anios.length === 0}
            onChange={setAnioOverride}
            hint={partial}
          />

          <MapControlField label="Categoría">
            <MapSelect
              value={categoria}
              onChange={(e) => onCategoriaChange(e.target.value as CategoriaFiscal)}
            >
              {CATEGORIA_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </MapSelect>
          </MapControlField>

          <MapControlField label="Medida">
            <MapSelect
              value={medida}
              onChange={(e) => setMedida(e.target.value as MedidaFiscal)}
            >
              {MEDIDAS_POR_CATEGORIA[categoria].map((option) => (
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
          />
          <MapKpi
            label="Menor valor"
            displayValue={bottom ? formatRank(bottom.value) : undefined}
            footer={bottom?.label}
            loading={loading}
            sources={SOURCE_BADGES}
          />
          <MapKpi
            label="Jurisdicciones"
            value={ranking.length > 0 ? ranking.length : null}
            footer={`${anio ?? '—'} · ${medidaLabel(medida)}`}
            loading={loading}
            sources={SOURCE_BADGES}
          />
        </>
      }
      map={
        <DashboardPanel
          className="h-full"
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
          contentClassName="flex min-h-0 h-full flex-col p-0"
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
          <div className="min-h-0 flex-1">
            <ChoroplethMap
              level="provincias"
              values={values}
              scale="linear"
              legend="continuous"
              palette={palette}
              centerZero={resultLegend}
              robustScale
              valueFormatter={(value) =>
                formatFiscalValue(value, medida, effectiveUnidad)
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
      }
      footer={
        <MapLegendNote>
          Fuente: ArgentinaDatos · Secretaría de Hacienda – Ejecución presupuestaria
          provincial (APNF) · INDEC – Población · BCRA – CER.
          {indexQuery.data?.actualizado
            ? ` Actualizado: ${formatDate(indexQuery.data.actualizado)}.`
            : ''}
          {partial ? ` ${anio}: ${partial}.` : ''}
        </MapLegendNote>
      }
      detail={
        <EjecucionDetalleSheet
          open={selection.detailOpen}
          onOpenChange={selection.onOpenChange}
          unitId={selection.selectedId}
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
      }
    />
  )
}
