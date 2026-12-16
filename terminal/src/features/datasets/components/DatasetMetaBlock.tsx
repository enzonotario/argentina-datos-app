import { formatDate, formatDateTime } from '@/lib/format'
import type { DatasetDefinition } from '@/features/datasets/catalog'

interface DatasetMetaBlockProps {
  dataset: DatasetDefinition
  /** Fecha del último dato observado en la serie/tabla. */
  lastDataDate: string | null
  /** Momento en que se consultó la API (cliente). */
  fetchedAt: string | null
}

export function DatasetMetaBlock({ dataset, lastDataDate, fetchedAt }: DatasetMetaBlockProps) {
  return (
    <dl className="text-muted-foreground grid gap-2 font-mono text-[10px] sm:grid-cols-2 lg:grid-cols-3">
      <MetaItem label="Agencia" value={dataset.agency} />
      <MetaItem label="Fuente original" value={dataset.originalSource} />
      <MetaItem label="Frecuencia" value={dataset.frequency} />
      <MetaItem label="Unidad" value={dataset.unit} />
      <MetaItem label="Cobertura" value={dataset.coverage} />
      <MetaItem label="Categoría" value={dataset.category} />
      <MetaItem
        label="Fecha del último dato"
        value={lastDataDate ? formatDate(lastDataDate) : '—'}
      />
      <MetaItem
        label="Fecha de consulta"
        value={fetchedAt ? formatDateTime(fetchedAt) : '—'}
      />
      <div className="min-w-0 sm:col-span-2 lg:col-span-1">
        <dt className="uppercase tracking-wider">Documentación</dt>
        <dd className="text-foreground truncate text-xs">
          <a
            href={dataset.docsUrl}
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:underline"
          >
            {dataset.docsUrl}
          </a>
        </dd>
      </div>
      <div className="min-w-0 sm:col-span-2 lg:col-span-3">
        <dt className="uppercase tracking-wider">Endpoint</dt>
        <dd className="text-foreground break-all text-xs">{dataset.endpointUrl}</dd>
      </div>
    </dl>
  )
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="uppercase tracking-wider">{label}</dt>
      <dd className="text-foreground text-xs">{value}</dd>
    </div>
  )
}
