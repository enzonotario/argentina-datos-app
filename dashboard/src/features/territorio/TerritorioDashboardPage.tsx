import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { Link } from '@tanstack/react-router'
import { Map, Users } from 'lucide-react'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { ProvinceDetailPanel } from '@/features/territorio/components/ProvinceDetailPanel'
import { ProvinciasMap } from '@/features/territorio/components/ProvinciasMap'
import { TerritorioSubNav } from '@/features/territorio/components/TerritorioSubNav'
import { useProvinciasRanking } from '@/hooks/territorio'
import { formatCompact, formatDate, formatNumber } from '@/lib/format'
import { PROVINCIAS_GEOJSON_SOURCE } from '@/services/territorio'
import type { ProvinciaRankingRow } from '@/types/territorio'

export function TerritorioDashboardPage() {
  const ranking = useProvinciasRanking()
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const rows = useMemo(() => ranking.data ?? [], [ranking.data])
  const selected = useMemo(
    () => rows.find((r) => r.id === selectedId) ?? null,
    [rows, selectedId],
  )

  const lastDate = useMemo(() => {
    for (const r of rows) {
      if (r.poblacionFecha) return r.poblacionFecha
    }
    return null
  }, [rows])

  const columns = useMemo<ColumnDef<ProvinciaRankingRow>[]>(
    () => [
      {
        id: 'rank',
        header: '#',
        cell: ({ row }) => row.index + 1,
        meta: { align: 'right', numeric: true },
      },
      {
        accessorKey: 'nombre',
        header: 'Provincia',
        cell: ({ row, getValue }) => (
          <button
            type="button"
            className="hover:text-foreground text-left underline-offset-2 hover:underline"
            onClick={() => setSelectedId(row.original.id)}
          >
            {getValue<string>()}
          </button>
        ),
      },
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

  const totalPop = rows.reduce((acc, r) => acc + (r.poblacion ?? 0), 0)

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Territorio</h1>
          <p className="text-muted-foreground text-xs">
            Provincias · mapa coroplético por población estimada (~2022)
          </p>
        </div>
        <TerritorioSubNav />
      </div>

      <p className="text-muted-foreground font-mono text-[10px]">
        Métrica provincial disponible: población estimada (Obras Públicas). No hay pack
        libre de desempleo/pobreza por provincia en un solo endpoint; el mapa usa
        población. GeoJSON simplificado desde{' '}
        <a
          href={PROVINCIAS_GEOJSON_SOURCE}
          target="_blank"
          rel="noreferrer"
          className="underline-offset-2 hover:underline"
        >
          IGN
        </a>
        .
      </p>

      <div className="flex flex-col gap-6">
        <DashboardSection
          title="Población"
          description="Cuántas provincias hay, cuánta gente suman y cuál es la más poblada."
          icon={Users}
          tone="territory"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={3}>
                <div className="bg-panel border-border flex h-full min-h-0 flex-col gap-1 overflow-hidden rounded-sm border p-2.5">
                  <div className="text-muted-foreground truncate font-mono text-[10px] tracking-wider uppercase">
                    Provincias
                  </div>
                  <div className="font-mono text-lg tabular-nums">
                    {ranking.isLoading ? '…' : ranking.isError ? '—' : rows.length}
                  </div>
                  <div className="text-muted-foreground mt-auto truncate font-mono text-[10px]">
                    Jurisdicciones · estático
                  </div>
                </div>
              </DashboardCell>
              <DashboardCell span={3}>
                <div className="bg-panel border-border flex h-full min-h-0 flex-col gap-1 overflow-hidden rounded-sm border p-2.5">
                  <div className="text-muted-foreground truncate font-mono text-[10px] tracking-wider uppercase">
                    Población sumada
                  </div>
                  <div className="font-mono text-lg tabular-nums">
                    {ranking.isLoading
                      ? '…'
                      : ranking.isError
                        ? '—'
                        : formatCompact(totalPop)}
                  </div>
                  <div className="text-muted-foreground mt-auto truncate font-mono text-[10px]">
                    Anual · {lastDate ? formatDate(lastDate) : '—'}
                  </div>
                </div>
              </DashboardCell>
              <DashboardCell span={3}>
                <div className="bg-panel border-border flex h-full min-h-0 flex-col gap-1 overflow-hidden rounded-sm border p-2.5">
                  <div className="text-muted-foreground truncate font-mono text-[10px] tracking-wider uppercase">
                    Top provincia
                  </div>
                  <div className="truncate font-mono text-sm" title={rows[0]?.nombre}>
                    {rows[0]?.nombre ?? (ranking.isLoading ? '…' : '—')}
                  </div>
                  <div className="text-muted-foreground mt-auto truncate font-mono text-[10px] tabular-nums">
                    {rows[0]?.poblacion != null
                      ? formatNumber(rows[0].poblacion, { maximumFractionDigits: 0 })
                      : '—'}
                  </div>
                </div>
              </DashboardCell>
              <DashboardCell span={3}>
                <div className="bg-panel border-border flex h-full min-h-0 flex-col justify-center gap-1 overflow-hidden rounded-sm border p-2.5">
                  <Link
                    to="/territorio/provincias"
                    className="font-mono text-[11px] uppercase underline-offset-2 hover:underline"
                  >
                    Tabla completa →
                  </Link>
                  <div className="text-muted-foreground truncate font-mono text-[10px]">
                    Ver ranking tabular
                  </div>
                </div>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection
          title="Mapa y ranking"
          description="Dónde vive la gente. Elegí una provincia en el mapa o en la tabla."
          icon={Map}
          tone="activity"
        >
          <DashboardGrid>
            <DashboardRow>
              <DashboardCell span={8}>
                <DashboardPanel
                  title="Mapa · población provincial"
                  description="Coroplético — click para detalle"
                  sourceName="datos.gob.ar"
                  sourceUrl="https://apis.datos.gob.ar/georef/api/provincias"
                  updatedAt={lastDate ?? undefined}
                  loading={ranking.isLoading}
                  error={
                    ranking.isError ? 'No se pudo cargar población provincial' : null
                  }
                  empty={!ranking.isLoading && !ranking.isError && rows.length === 0}
                  contentClassName="p-0"
                >
                  <ProvinciasMap
                    rows={rows}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    height={440}
                  />
                </DashboardPanel>
              </DashboardCell>
              <DashboardCell span={4}>
                <DashboardPanel
                  title="Detalle provincia"
                  description={selected?.nombre ?? 'Sin selección'}
                  sourceName="Georef"
                  updatedAt={selected?.poblacionFecha ?? undefined}
                  contentClassName="min-h-0 overflow-auto"
                >
                  <ProvinceDetailPanel province={selected} />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>

            <DashboardRow>
              <DashboardCell span={12}>
                <DashboardPanel
                  title="Ranking poblacional"
                  description="24 jurisdicciones"
                  sourceName="datos.gob.ar"
                  updatedAt={lastDate ?? undefined}
                  loading={ranking.isLoading}
                  error={ranking.isError ? 'Error al cargar ranking' : null}
                  empty={!ranking.isLoading && !ranking.isError && rows.length === 0}
                >
                  <DashboardTable
                    data={rows}
                    columns={columns}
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
