import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { MetricCard } from '@/components/metrics/MetricCard'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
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
  { id: 'tasa', label: 'Tasa cada 100.000 hab.' },
  { id: 'victimas', label: 'Víctimas' },
]

interface RankingRow {
  id: string
  nombre: string
  provinciaNombre: string
  value: number | null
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

function nativeSelectClass() {
  return 'border-border bg-background text-foreground h-7 max-w-full rounded-sm border px-1.5 font-mono text-[11px]'
}

export function DelitosPage() {
  const indexQuery = useDelitosIndex()
  const tiposQuery = useDelitosTipos()
  const indiceQuery = useDepartamentosIndice()

  const years = indexQuery.data?.anios ?? []
  const latestYear = indexQuery.data?.ultimoAnio ?? years[years.length - 1] ?? null

  const [anioOverride, setAnioOverride] = useState<number | null>(null)
  const [tipoId, setTipoId] = useState(DELITO_TIPO_TODOS)
  const [metrica, setMetrica] = useState<DelitoMetrica>('hechos')
  const [level, setLevel] = useState<DelitosLevel>('departamentos')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [search, setSearch] = useState('')

  const anio = anioOverride ?? latestYear
  const previousAnio =
    anio != null && years.includes(anio - 1) ? anio - 1 : null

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
          provinciaNombre: named?.provinciaNombre ?? '',
          value: delitoMetricValue(row, tipoId, metrica),
        }
      })
      .sort((a, b) => (b.value ?? -1) - (a.value ?? -1))
  }, [year, names, tipoId, metrica])

  const filteredRanking = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('es')
    if (!q) return ranking
    return ranking.filter(
      (r) =>
        r.nombre.toLocaleLowerCase('es').includes(q) ||
        r.provinciaNombre.toLocaleLowerCase('es').includes(q) ||
        r.id.includes(q),
    )
  }, [ranking, search])

  const top = year ? maxUnit(year, tipoId, metrica) : null
  const topName = top ? (names.get(top.id)?.nombre ?? top.id) : null
  const totalPais = year ? nationalHechos(year, tipoId) : null
  const residual = year?.residual.hechos ?? null
  const tasaUnavailable = anio != null && anio < 2010
  const selectedName = selectedId
    ? (names.get(selectedId)?.nombre ?? selectedId)
    : ''
  const selectedProvince = selectedId
    ? (names.get(selectedId)?.provinciaNombre ?? '')
    : ''

  const tipoNombre =
    tipoId === DELITO_TIPO_TODOS
      ? 'Todos los delitos'
      : (tiposQuery.data?.find((t) => t.id === tipoId)?.nombre ?? tipoId)

  const loading =
    indexQuery.isLoading || yearQuery.isLoading || tiposQuery.isLoading
  const error =
    indexQuery.isError || yearQuery.isError
      ? 'No se pudieron cargar los delitos'
      : null

  const seriePoint =
    anio != null ? seriePointForYear(serieQuery.data, anio) : undefined
  const previousSeriePoint =
    previousAnio != null
      ? seriePointForYear(serieQuery.data, previousAnio)
      : undefined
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

  function selectUnit(id: string) {
    setSelectedId(id)
    setDetailOpen(true)
  }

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
        cell: ({ row, getValue }) => (
          <button
            type="button"
            className="hover:text-foreground text-left underline-offset-2 hover:underline"
            onClick={(event) => {
              event.stopPropagation()
              selectUnit(row.original.id)
            }}
          >
            {getValue<string>()}
          </button>
        ),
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
    [level, metrica],
  )

  const csvRows = filteredRanking.map((r, i) => ({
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
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Mapa del delito</h1>
          <p className="text-muted-foreground text-xs">
            Hechos delictivos por departamento y provincia · SNIC
          </p>
        </div>
        <TerritorioSubNav />
      </div>

      <div
        className="flex flex-wrap items-end gap-3"
        {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
      >
        <label className="text-muted-foreground flex min-w-[180px] flex-col gap-1 font-mono text-[10px] uppercase">
          Año {anio ?? '—'}
          <input
            type="range"
            min={minYear ?? 2000}
            max={maxYear ?? 2025}
            step={1}
            value={anio ?? maxYear ?? 2025}
            disabled={years.length === 0}
            onChange={(e) => setAnioOverride(Number(e.target.value))}
            className="accent-foreground h-7 w-44"
          />
        </label>
        <label className="text-muted-foreground flex flex-col gap-1 font-mono text-[10px] uppercase">
          Tipo de delito
          <select
            className={nativeSelectClass()}
            value={tipoId}
            onChange={(e) => setTipoId(e.target.value)}
          >
            <option value={DELITO_TIPO_TODOS}>Todos los delitos</option>
            {(tiposQuery.data ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="text-muted-foreground flex flex-col gap-1 font-mono text-[10px] uppercase">
          Métrica
          <select
            className={nativeSelectClass()}
            value={metrica}
            onChange={(e) => setMetrica(e.target.value as DelitoMetrica)}
          >
            {METRICA_TABS.map((tab) => (
              <option key={tab.id} value={tab.id}>
                {tab.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-muted-foreground flex flex-col gap-1 font-mono text-[10px] uppercase">
          Nivel
          <select
            className={nativeSelectClass()}
            value={level}
            onChange={(e) => {
              setLevel(e.target.value as DelitosLevel)
              setSelectedId(null)
              setDetailOpen(false)
            }}
          >
            <option value="departamentos">Departamentos</option>
            <option value="provincias">Provincias</option>
          </select>
        </label>
      </div>

      <p className="text-muted-foreground font-mono text-[10px]">
        Fuente: ArgentinaDatos · datos subyacentes del Ministerio de Seguridad
        (SNIC) y de población del INDEC.
        {year?.actualizado
          ? ` Actualizado: ${formatDate(year.actualizado)}.`
          : ''}
        {tasaUnavailable
          ? ' Las tasas cada 100.000 habitantes no están disponibles antes de 2010.'
          : ''}
      </p>

      <DashboardGrid>
        <DashboardRow height={KPI_ROW_HEIGHT}>
          <DashboardCell span={4}>
            {totalPais != null ? (
              <MetricCard
                label="Total país"
                value={totalPais}
                format="number"
                unit="hechos"
                footer={`${anio ?? '—'} · ${tipoNombre}`}
                sources={SOURCE_BADGES}
                panelKey="total-pais-delitos"
              />
            ) : (
              <div className="bg-panel border-border flex h-full flex-col gap-1 rounded-sm border p-2.5">
                <div className="text-muted-foreground font-mono text-[10px] tracking-wider uppercase">
                  Total país
                </div>
                <div className="font-mono text-lg">{loading ? '…' : '—'}</div>
              </div>
            )}
          </DashboardCell>
          <DashboardCell span={4}>
            {top ? (
              <MetricCard
                label="Mayor valor"
                value={top.value}
                format="number"
                footer={topName ?? top.id}
                footerTitle={topName ?? top.id}
                sources={SOURCE_BADGES}
                panelKey="mayor-valor-delitos"
              />
            ) : (
              <div className="bg-panel border-border flex h-full flex-col gap-1 rounded-sm border p-2.5">
                <div className="text-muted-foreground font-mono text-[10px] tracking-wider uppercase">
                  Mayor valor
                </div>
                <div className="font-mono text-lg">
                  {loading ? '…' : metrica === 'tasa' && tasaUnavailable ? 'Sin tasa' : '—'}
                </div>
              </div>
            )}
          </DashboardCell>
          <DashboardCell span={4}>
            {residual != null ? (
              <MetricCard
                label="Sin ubicación"
                value={residual}
                format="number"
                unit="hechos"
                footer={`${formatNumber(residual, { maximumFractionDigits: 0 })} hechos sin ubicación geográfica`}
                sources={SOURCE_BADGES}
                panelKey="residual-delitos"
              />
            ) : (
              <div className="bg-panel border-border flex h-full flex-col gap-1 rounded-sm border p-2.5">
                <div className="text-muted-foreground font-mono text-[10px] tracking-wider uppercase">
                  Sin ubicación
                </div>
                <div className="font-mono text-lg">{loading ? '…' : '—'}</div>
              </div>
            )}
          </DashboardCell>
        </DashboardRow>

        <DashboardRow height={560}>
          <DashboardCell span={8}>
            <DashboardPanel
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
              contentClassName="min-h-0 p-0"
            >
              <ChoroplethMap
                level={level}
                values={values}
                scale="quantile"
                legend="piecewise"
                palette="greenToRed"
                valueFormatter={(v) => formatMetric(v, metrica)}
                selectedId={selectedId}
                onSelect={selectUnit}
                height={500}
                tooltipExtra={(ctx) => [`ID ${ctx.id}`]}
              />
            </DashboardPanel>
          </DashboardCell>
          <DashboardCell span={4}>
            <DashboardPanel
              title="Ranking de delitos"
              description="Ordenable · buscar unidad"
              panelKey="ranking-delitos"
              sources={SOURCE_BADGES}
              updatedAt={year?.actualizado}
              loading={loading}
              error={error}
              empty={!loading && !error && ranking.length === 0}
              contentClassName="min-h-0 overflow-hidden"
              actions={
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={csvRows.length === 0}
                  onClick={() => downloadCsv('delitos-ranking.csv', csvRows)}
                  className="font-mono text-[10px] uppercase"
                >
                  CSV
                </Button>
              }
            >
              <div className="flex h-full min-h-0 flex-col gap-2">
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar departamento o provincia"
                  className="h-7 font-mono text-[11px]"
                />
                <div className="min-h-0 flex-1 overflow-auto">
                  <DashboardTable
                    data={filteredRanking}
                    columns={columns}
                    initialSorting={[{ id: 'value', desc: true }]}
                    onRowClick={(row) => selectUnit(row.id)}
                    isRowSelected={(row) => row.id === selectedId}
                  />
                </div>
              </div>
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>

      <DelitoDetalleSheet
        open={detailOpen && selectedId != null}
        onOpenChange={setDetailOpen}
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
    </div>
  )
}
