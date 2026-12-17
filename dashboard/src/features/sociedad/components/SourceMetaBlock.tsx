import { formatDate } from '@/lib/format'

export interface SourceMeta {
  agency: string
  url: string
  frequency: string
  unit?: string
  lastDataDate?: string | null
}

interface SourceMetaBlockProps {
  meta: SourceMeta
}

export function SourceMetaBlock({ meta }: SourceMetaBlockProps) {
  return (
    <dl className="text-muted-foreground grid gap-1 font-mono text-[10px] sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <dt className="tracking-wider uppercase">Agencia</dt>
        <dd className="text-foreground text-xs">{meta.agency}</dd>
      </div>
      <div>
        <dt className="tracking-wider uppercase">Frecuencia</dt>
        <dd className="text-foreground text-xs">{meta.frequency}</dd>
      </div>
      <div>
        <dt className="tracking-wider uppercase">Último dato</dt>
        <dd className="text-foreground text-xs">
          {meta.lastDataDate ? formatDate(meta.lastDataDate) : '—'}
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="tracking-wider uppercase">API</dt>
        <dd className="text-foreground truncate text-xs">
          <a
            href={meta.url}
            target="_blank"
            rel="noreferrer"
            className="underline-offset-2 hover:underline"
          >
            {meta.url}
          </a>
        </dd>
      </div>
    </dl>
  )
}
