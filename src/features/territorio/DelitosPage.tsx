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
  MapSegmentedToggle,
  MapYearSlider,
  useMapSelection,
  type MapRankingRow,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { Button } from '@/components/ui/button'
import { DelitoDetalleSheet } from '@/features/territorio/components/DelitoDetalleSheet'
import { TerritorioSubNav } from '@/features/territorio/components/TerritorioSubNav'
import { downloadCsv } from '@/features/territorio/lib/csv'
import {
  delitoMetricValue,
  findUnidad,
  maxUnit,
  nationalHechos,
  seriePointForYear,
  snapshotFromSeriePoint,
  snapshotFromUnidad,
  valuesById,
} from '@/features/territorio/lib/delitos'
import { useDepartamentosIndice } from '@/hooks/territorio/useGeo'
import {
  useDelitosAnio,
  useDelitosIndex,
  useDelitosSerie,
  useDelitosTipos,
} from '@/hooks/territorio/useDelitos'
import { formatDate, formatNumber } from '@/lib/format'
import { SEGURIDAD_SOURCES } from '@/services/seguridad'
import {
  DELITO_TIPO_TODOS,
  type DelitoMetrica,
  type DelitosLevel,
} from '@/types/seguridad'

const SOURCE_BADGES = [
  { name: 'ArgentinaDatos', url: SEGURIDAD_SOURCES.departamentos.url },
]

const METRICA_TABS: { id: DelitoMetrica; label: string }[] = [
  { id: 'hechos', label: 'Hechos' },
  { id: 'tasa', label: 'Tasa' },
  { id: 'victimas', label: 'Víctimas' },
]

interface RankingRow extends MapRankingRow {
  nombre: string
  provinciaNombre: string
}

function formatMetric(value: number, metrica: DelitoMetrica): string {
  if (metrica === 'tasa') {
    return `${formatNumber(value, { maximumFractionDigits: 1 })} / 100.000 hab.`
  }
  return formatNumber(value, { maximumFractionDigits: 0 })
}

function formatTableMetric(value: number, metrica: DelitoMetrica): string {
  if (metrica === 'tasa') {
    return formatNumber(value, { maximumFractionDigits: 1 })
  }
  return formatNumber(value, { maximumFractionDigits: 0 })
}

function departmentLabel(
  nombre: string,
  provinciaNombre: string | undefined,
  level: DelitosLevel,
): string {
  if (level !== 'departamentos') return nombre
  if (!provinciaNombre || provinciaNombre === nombre) return nombre
  return `${nombre} · ${provinciaNombre}`
}

export function DelitosPage() {
  const indexQuery = useDelitosIndex()
  const tiposQuery = useDelitosTipos()
  const indiceQuery = useDepartamentosIndice()
  const { selectedId, detailOpen, select, clear, onOpenChange } = useMapSelection()

  const years = indexQuery.data?.anios ?? []
  const latestYear = indexQuery.data?.ultimoAnio ?? years[years.length - 1] ?? null

  const [anioOverride, setAnioOverride] = useState<number | null>(null)
  const [tipoId, setTipoId] = useState(DELITO_TIPO_TODOS)
  const [metrica, setMetrica] = useState<DelitoMetrica>('hechos')
  const [level, setLevel] = useState<DelitosLevel>('departamentos')

  const anio = anioOverride ?? latestYear
  const previousAnio = anio != null && years.includes(anio - 1) ? anio - 1 : null

  const yearQuery = useDelitosAnio(level, anio)
  const previousYearQuery = useDelitosAnio(
    level,
    selectedId != null ? previousAnio : null,
  )
  const serieQuery = useDelitosSerie(level, selectedId)

  const names = useMemo(() => {
    const map = new Map<string, { nombre: string; provinciaNombre: string }>()
    for (const row of indiceQuery.data?.departamentos ?? []) {
      if (level === 'departamentos') {
        map.set(row.id, {
          nombre: row.nombre,
          provinciaNombre: row.provinciaNombre,
        })
      } else {
        map.set(row.provinciaId, {
          nombre: row.provinciaNombre,
          provinciaNombre: row.provinciaNombre,
        })
      }
    }
    return map
  }, [indiceQuery.data, level])

  const year = yearQuery.data
  const values = useMemo(
    () => (year ? valuesById(year, tipoId, metrica) : {}),
    [year, tipoId, metrica],
  )

  const ranking = useMemo<RankingRow[]>(() => {
    if (!year) return []
    return year.unidades
      .map((row) => {
        const named = names.get(row.id)
        return {
          id: row.id,
          nombre: named?.nombre ?? row.id,
          label: named?.nombre ?? row.id,
          provinciaNombre: named?.provinciaNombre ?? '',
          sublabel:
            level === 'departamentos' ? (named?.provinciaNombre ?? '') : undefined,
          value: delitoMetricValue(row, tipoId, metrica),
        }
      })
      .sort((a, b) => (b.value ?? -1) - (a.value ?? -1))
  }, [year, names, tipoId, metrica, level])

  const top = year ? maxUnit(year, tipoId, metrica) : null
  const topNamed = top ? names.get(top.id) : undefined
  const topName = top
    ? departmentLabel(topNamed?.nombre ?? top.id, topNamed?.provinciaNombre, level)
    : null
  const totalPais = year ? nationalHechos(year, tipoId) : null
  const residual = year?.residual.hechos ?? null
  const tasaUnavailable = anio != null && anio < 2010
  const selectedName = selectedId ? (names.get(selectedId)?.nombre ?? selectedId) : ''
  const selectedProvince = selectedId
    ? (names.get(selectedId)?.provinciaNombre ?? '')
    : ''

  const tipoNombre =
    tipoId === DELITO_TIPO_TODOS
      ? 'Todos los delitos'
      : (tiposQuery.data?.find((t) => t.id === tipoId)?.nombre ?? tipoId)

  const loading = indexQuery.isLoading || yearQuery.isLoading || tiposQuery.isLoading
  const error =
    indexQuery.isError || yearQuery.isError ? 'No se pudieron cargar los delitos' : null

  const seriePoint = anio != null ? seriePointForYear(serieQuery.data, anio) : undefined
  const previousSeriePoint =
    previousAnio != null ? seriePointForYear(serieQuery.data, previousAnio) : undefined
  const yearUnit = selectedId ? findUnidad(year, selectedId) : undefined
  const previousYearUnit = selectedId
    ? findUnidad(previousYearQuery.data, selectedId)
    : undefined

  const snapshot = selectedId
    ? seriePoint
      ? snapshotFromSeriePoint(selectedId, seriePoint)
      : yearUnit
        ? snapshotFromUnidad(yearUnit)
        : null
    : null
  const previousSnapshot = selectedId
    ? previousSeriePoint
      ? snapshotFromSeriePoint(selectedId, previousSeriePoint)
      : previousYearUnit
        ? snapshotFromUnidad(previousYearUnit)
        : null
    : null

  const columns = useMemo<ColumnDef<RankingRow>[]>(
    () => [
      {
        id: 'rank',
        header: '#',
        cell: ({ row }) => row.index + 1,
        meta: { align: 'right', numeric: true },
      },
      {
        accessorKey: 'nombre',
        header: level === 'provincias' ? 'Provincia' : 'Departamento',
        cell: ({ row, getValue }) => {
          const province = level === 'departamentos' ? row.original.provinciaNombre : ''
          const title = departmentLabel(getValue<string>(), province || undefined, level)
          return (
            <button
              type="button"
              className="hover:text-foreground max-w-[16rem] text-left underline-offset-2 hover:underline"
              title={title}
              onClick={(event) => {
                event.stopPropagation()
                select(row.original.id)
              }}
            >
              <span className="block truncate">{getValue<string>()}</span>
              {province && province !== getValue<string>() ? (
                <span className="text-muted-foreground block truncate font-mono text-[10px]">
                  {province}
                </span>
              ) : null}
            </button>
          )
        },
      },
      ...(level === 'departamentos'
        ? [
            {
              accessorKey: 'provinciaNombre',
              header: 'Provincia',
            } satisfies ColumnDef<RankingRow>,
          ]
        : []),
      {
        accessorKey: 'value',
        header:
          metrica === 'tasa'
            ? 'Tasa / 100.000'
            : metrica === 'victimas'
              ? 'Víctimas'
              : 'Hechos',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : formatTableMetric(v, metrica)
        },
      },
    ],
    [level, metrica, select],
  )

  const csvFromRows = (rows: RankingRow[]) =>
    rows.map((r, i) => ({
      rank: i + 1,
      id: r.id,
      nombre: r.nombre,
      provincia: r.provinciaNombre,
      valor: r.value,
      anio,
      tipo: tipoNombre,
      metrica,
    }))

  const minYear = years[0]
  const maxYear = years[years.length - 1]

  return (
    <MapExplorerLayout
      header={
        <div className="flex flex-col-reverse gap-3">
          <div>
            <h1 className="text-sm font-semibold tracking-tight">Mapa del delito</h1>
            <p className="text-muted-foreground text-xs">
              Hechos delictivos por departamento y provincia · SNIC
            </p>
          </div>
          <TerritorioSubNav />
        </div>
      }
      controls={
        <MapControls>
          <MapYearSlider
            value={anio}
            min={minYear ?? 2000}
            max={maxYear ?? 2025}
            disabled={years.length === 0}
            onChange={setAnioOverride}
          />
          <MapControlField label="Tipo de delito">
            <MapSelect value={tipoId} onChange={(e) => setTipoId(e.target.value)}>
              <option value={DELITO_TIPO_TODOS}>Todos los delitos</option>
              {(tiposQuery.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre}
                </option>
              ))}
            </MapSelect>
          </MapControlField>
          <MapSegmentedToggle
            label="Métrica"
            value={metrica}
            options={METRICA_TABS}
            onChange={setMetrica}
          />
          <MapSegmentedToggle
            label="Nivel"
            value={level}
            options={[
              { id: 'departamentos', label: 'Departamentos' },
              { id: 'provincias', label: 'Provincias' },
            ]}
            onChange={(next) => {
              setLevel(next)
              clear()
            }}
          />
        </MapControls>
      }
      summary={
        <>
          <MapKpi
            label="Total país"
            value={totalPais}
            format="number"
            unit="hechos"
            footer={`${anio ?? '—'} · ${tipoNombre}`}
            sources={SOURCE_BADGES}
            panelKey="total-pais-delitos"
            loading={loading}
          />
          <MapKpi
            label="Mayor valor"
            value={top?.value ?? null}
            displayValue={
              top
                ? undefined
                : metrica === 'tasa' && tasaUnavailable
                  ? 'Sin tasa'
                  : undefined
            }
            format="number"
            footer={topName ?? top?.id}
            footerTitle={topName ?? top?.id}
            sources={SOURCE_BADGES}
            panelKey="mayor-valor-delitos"
            loading={loading}
          />
          <MapKpi
            label="Sin ubicación"
            value={residual}
            format="number"
            unit="hechos"
            footer={
              residual != null
                ? `${formatNumber(residual, { maximumFractionDigits: 0 })} hechos sin ubicación geográfica`
                : undefined
            }
            sources={SOURCE_BADGES}
            panelKey="residual-delitos"
            loading={loading}
          />
        </>
      }
      map={
        <DashboardPanel
          className="h-full"
          title="Mapa de delitos"
          description={`${anio ?? '—'} · ${tipoNombre} · ${
            level === 'provincias' ? 'provincias' : 'departamentos'
          }`}
          panelKey="mapa-delitos"
          sources={SOURCE_BADGES}
          updatedAt={year?.actualizado}
          loading={loading}
          error={error}
          empty={!loading && !error && !year}
          contentClassName="flex min-h-0 h-full flex-col p-0"
        >
          <div className="min-h-0 flex-1">
            <ChoroplethMap
              level={level}
              values={values}
              scale="quantile"
              legend="piecewise"
              palette="greenToRed"
              valueFormatter={(v) => formatMetric(v, metrica)}
              selectedId={selectedId}
              onSelect={select}
              height="fill"
              tooltipExtra={(ctx) => [`ID ${ctx.id}`]}
            />
          </div>
        </DashboardPanel>
      }
      aside={
        <DashboardPanel
          className="h-auto"
          title="Ranking de delitos"
          description="Ordenable · buscar unidad"
          panelKey="ranking-delitos"
          sources={SOURCE_BADGES}
          updatedAt={year?.actualizado}
          loading={loading}
          error={error}
          empty={!loading && !error && ranking.length === 0}
          actions={
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={ranking.length === 0}
              onClick={() => downloadCsv('delitos-ranking.csv', csvFromRows(ranking))}
              className="font-mono text-[10px] uppercase"
            >
              CSV
            </Button>
          }
        >
          <MapRanking
            rows={ranking}
            selectedId={selectedId}
            onSelect={select}
            formatValue={(value) =>
              value == null ? '—' : formatTableMetric(value, metrica)
            }
            topN={8}
            searchable
            searchPlaceholder="Buscar departamento o provincia"
            dialogTitle="Ranking de delitos"
            dialogColumns={columns}
            csvFilename="delitos-ranking.csv"
            csvFromRows={csvFromRows}
            sources={SOURCE_BADGES}
            updatedAt={year?.actualizado}
          />
        </DashboardPanel>
      }
      footer={
        <MapLegendNote>
          Fuente: ArgentinaDatos · datos subyacentes del Ministerio de Seguridad (SNIC) y
          de población del INDEC.
          {year?.actualizado ? ` Actualizado: ${formatDate(year.actualizado)}.` : ''}
          {tasaUnavailable
            ? ' Las tasas cada 100.000 habitantes no están disponibles antes de 2010.'
            : ''}
        </MapLegendNote>
      }
      detail={
        <DelitoDetalleSheet
          open={detailOpen}
          onOpenChange={onOpenChange}
          level={level}
          unitId={selectedId}
          unitName={selectedName}
          provinceName={selectedProvince}
          anio={anio}
          snapshot={snapshot}
          previous={previousSnapshot}
          tipos={tiposQuery.data}
          serie={serieQuery.data}
          serieLoading={serieQuery.isLoading}
          serieError={serieQuery.isError}
        />
      }
    />
  )
}
