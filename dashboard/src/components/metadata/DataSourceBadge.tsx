import { ExternalLink } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { toDocsUrl } from '@/lib/source-docs'
import { cn } from '@/lib/utils'

interface DataSourceBadgeProps {
  name: string
  url?: string
  /** Compact badge for MetricCard footers. */
  size?: 'default' | 'sm'
  className?: string
}

export function DataSourceBadge({
  name,
  url,
  size = 'default',
  className,
}: DataSourceBadgeProps) {
  const sm = size === 'sm'
  const content = (
    <>
      {name}
      {url ? (
        <ExternalLink className={sm ? 'size-2' : 'size-2.5'} />
      ) : null}
    </>
  )

  const badgeClass = cn(
    'gap-0.5 font-mono font-normal',
    sm ? 'px-1 py-0 text-[9px] leading-tight' : 'gap-1 text-[10px]',
    className,
  )

  if (sm) {
    const linkClass = cn(
      'text-muted-foreground inline-flex items-center gap-0.5 font-mono text-[9px] leading-tight underline decoration-dotted underline-offset-2',
      url && 'hover:text-foreground hover:decoration-solid',
      className,
    )
    if (!url) return <span className={linkClass}>{name}</span>
    return (
      <a
        href={toDocsUrl(url)}
        target="_blank"
        rel="noreferrer"
        className={linkClass}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.stopPropagation()}
      >
        {content}
      </a>
    )
  }

  if (url) {
    return (
      <a
        href={toDocsUrl(url)}
        target="_blank"
        rel="noreferrer"
        className="inline-flex"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.stopPropagation()}
      >
        <Badge variant="outline" className={badgeClass}>
          {content}
        </Badge>
      </a>
    )
  }

  return (
    <Badge variant="outline" className={badgeClass}>
      {content}
    </Badge>
  )
}
