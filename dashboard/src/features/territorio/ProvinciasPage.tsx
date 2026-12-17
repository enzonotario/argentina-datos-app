import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Button } from '@/components/ui/button'
import { ProvinceDetailPanel } from '@/features/territorio/components/ProvinceDetailPanel'
import { TerritorioSubNav } from '@/features/territorio/components/TerritorioSubNav'
import { downloadCsv } from '@/features/territorio/lib/csv'
import { useProvinciasRanking } from '@/hooks/territorio'
import { formatDate, formatNumber } from '@/lib/format'
import type { ProvinciaRankingRow } from '@/types/territorio'

export function ProvinciasPage() {
  const ranking = useProvinciasRanking()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const rows = useMemo(() => ranking.data ?? [], [ranking.data])
  const selected = useMemo(
    () => rows.find((r) => r.id === selectedId) ?? null,
    [rows, selectedId],
  )

  const lastDate = rows.find((r) => r.poblacionFecha)?.poblacionFecha ?? null

  const columns = useMemo<ColumnDef<ProvinciaRankingRow>[]>(
    () => [
      {
        id: 'rank',
        header: '#',
        cell: ({ row }) => row.index + 1,
        meta: { align: 'right', numeric: true },
      },
      {
        accessorKey: 'id',
        header: 'ID',
        meta: { numeric: true },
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
        header: '% país',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null>()
          return v == null ? '—' : `${formatNumber(v * 100)}%`
        },
      },
      {
        accessorKey: 'poblacionFecha',
        header: 'Fecha',
        cell: ({ getValue }) => {
          const v = getValue<string | null>()
          return v ? formatDate(v) : '—'
        },
      },
      {
        id: 'centroide',
        header: 'Centroide',
        meta: { align: 'right', numeric: true },
        cell: ({ row }) =>
          `${formatNumber(row.original.centroide.lat, { maximumFractionDigits: 2 })}, ${formatNumber(row.original.centroide.lon, { maximumFractionDigits: 2 })}`,
      },
      {
        accessorKey: 'seriesId',
        header: 'Serie',
        cell: ({ getValue }) => getValue<string | null>() ?? '—',
      },
    ],
    [],
  )

  const csvRows = rows.map((r, i) => ({
    rank: i + 1,
    id: r.id,
    nombre: r.nombre,
    poblacion: r.poblacion,
    share: r.share,
    fecha: r.poblacionFecha,
    lat: r.centroide.lat,
    lon: r.centroide.lon,
    series_id: r.seriesId,
  }))

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Provincias</h1>
          <p className="text-muted-foreground text-xs">
            Tabla de jurisdicción · población estimada y centroides
          </p>
        </div>
        <TerritorioSubNav />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground font-mono text-[10px]">
          Agencia: Georef AR + Ministerio de Obras Públicas · Frecuencia: anual · Último
          dato: {lastDate ? formatDate(lastDate) : '—'}
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={csvRows.length === 0}
            onClick={() => downloadCsv('provincias.csv', csvRows)}
            className="font-mono text-[10px] uppercase"
          >
            Descargar CSV
          </Button>
          <a
            href="https://apis.datos.gob.ar/georef/api/provincias?campos=id,nombre,centroide"
            target="_blank"
            rel="noreferrer"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
          >
            API Georef
          </a>
        </div>
      </div>

      <div className="grid gap-2 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <DashboardPanel
            title="Provincias"
            description="Métricas disponibles"
            sourceName="datos.gob.ar"
            updatedAt={lastDate ?? undefined}
            loading={ranking.isLoading}
            error={ranking.isError ? 'No se pudo cargar provincias' : null}
            empty={!ranking.isLoading && !ranking.isError && rows.length === 0}
          >
            <DashboardTable
              data={rows}
              columns={columns}
              initialSorting={[{ id: 'poblacion', desc: true }]}
            />
          </DashboardPanel>
        </div>
        <div className="lg:col-span-4">
          <DashboardPanel
            title="Detalle"
            description={selected?.nombre ?? 'Click en una fila'}
            sourceName="Georef"
            updatedAt={selected?.poblacionFecha ?? undefined}
          >
            <ProvinceDetailPanel province={selected} />
          </DashboardPanel>
        </div>
      </div>
    </div>
  )
}
