import { useMemo } from 'react'
import { Link, useParams } from '@tanstack/react-router'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DatasetDownloadButtons } from '@/features/datasets/components/DatasetDownloadButtons'
import { DatasetMetaBlock } from '@/features/datasets/components/DatasetMetaBlock'
import { EndpointCopy } from '@/features/datasets/components/EndpointCopy'
import { PaginatedDashboardTable } from '@/features/datasets/components/PaginatedDashboardTable'
import { getDataset, lastDataDate } from '@/features/datasets/catalog'
import { useDatasetRows } from '@/features/datasets/hooks/useDataset'

export function DatasetDetailPage({
  datasetId: datasetIdProp,
}: {
  /** When rendered under `/embed`, route params are unavailable — pass explicitly. */
  datasetId?: string
} = {}) {
  const params = useParams({ strict: false }) as { dataset?: string }
  const datasetId = datasetIdProp ?? params.dataset ?? ''
  const dataset = getDataset(datasetId)
  const query = useDatasetRows(dataset)

  const lastDate = useMemo(
    () => (query.data ? lastDataDate(query.data) : null),
    [query.data],
  )

  const liveStamp = useMemo(() => {
    const rows = query.data ?? []
    for (let i = rows.length - 1; i >= 0; i--) {
      const row = rows[i]
      if (row?.live && typeof row.fechaActualizacion === 'string') {
        return row.fechaActualizacion
      }
    }
    return null
  }, [query.data])

  const panelSources = useMemo(() => {
    if (!dataset) return []
    if (dataset.sources && dataset.sources.length > 0) return dataset.sources
    return [{ name: dataset.agency, url: dataset.endpointUrl }]
  }, [dataset])

  const fetchedAt =
    query.dataUpdatedAt > 0 ? new Date(query.dataUpdatedAt).toISOString() : null

  const chartSeries = useMemo(() => {
    if (!dataset?.chartable || !query.data || query.data.length === 0) return []
    const keys =
      dataset.chartKeys?.filter((k) =>
        query.data!.some((r) => typeof r[k] === 'number'),
      ) ??
      (query.data.some((r) => typeof r.valor === 'number') ? ['valor'] : [])

    return keys.map((key) => ({
      id: key,
      name: key,
      type: 'line' as const,
      data: query
        .data!.filter((r) => typeof r[key] === 'number' && r.fecha)
        .map((r) => ({ date: String(r.fecha), value: r[key] as number })),
    }))
  }, [dataset, query.data])

  if (!dataset) {
    return (
      <div className="space-y-3">
        <Link
          to="/datos"
          className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
        >
          ← Catálogo
        </Link>
        <DashboardPanel title="Dataset no encontrado" error={`No existe «${datasetId}»`} />
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Link
            to="/datos"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
          >
            ← Catálogo
          </Link>
          <h1 className="mt-1 text-sm font-semibold tracking-tight">{dataset.name}</h1>
          <p className="text-muted-foreground text-xs">{dataset.description}</p>
        </div>
        <DatasetDownloadButtons
          id={dataset.id}
          rows={query.data ?? []}
          disabled={query.isLoading || query.isError}
        />
      </div>

      <DashboardPanel title="Trazabilidad" contentClassName="p-3">
        <DatasetMetaBlock
          dataset={dataset}
          lastDataDate={lastDate}
          fetchedAt={fetchedAt}
        />
      </DashboardPanel>

      <DashboardPanel title="API" contentClassName="p-3">
        <EndpointCopy endpointUrl={dataset.endpointUrl} />
        <p className="text-muted-foreground mt-2 font-mono text-[10px]">
          Docs:{' '}
          <a
            href={dataset.docsUrl}
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:underline"
          >
            {dataset.docsUrl}
          </a>
        </p>
      </DashboardPanel>

      {dataset.chartable ? (
        <DashboardPanel
          title="Serie"
          loading={query.isLoading}
          error={query.isError ? 'No se pudo cargar la serie' : null}
          empty={!query.isLoading && !query.isError && chartSeries.every((s) => s.data.length === 0)}
          sources={panelSources}
          updatedAt={liveStamp ?? lastDate ?? undefined}
          updatedAtLabel={liveStamp ? 'act.' : undefined}
          updatedAtPattern={liveStamp ? 'dd/MM HH:mm' : undefined}
          contentClassName="p-2"
        >
          <TimeSeriesChart series={chartSeries} height={320} showLegend={chartSeries.length > 1} />
        </DashboardPanel>
      ) : null}

      <DashboardPanel
        title="Datos"
        description={query.data ? `${query.data.length} filas` : undefined}
        loading={query.isLoading}
        error={query.isError ? 'No se pudo cargar el dataset' : null}
        empty={!query.isLoading && !query.isError && (query.data?.length ?? 0) === 0}
        sources={panelSources}
        updatedAt={liveStamp ?? lastDate ?? undefined}
        updatedAtLabel={liveStamp ? 'act.' : undefined}
        updatedAtPattern={liveStamp ? 'dd/MM HH:mm' : undefined}
        contentClassName="p-0"
      >
        <PaginatedDashboardTable rows={query.data ?? []} />
      </DashboardPanel>
    </div>
  )
}
