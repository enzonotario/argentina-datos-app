import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { cn } from '@/lib/utils'

export interface MapExplorerLayoutProps {
  header?: ReactNode
  controls?: ReactNode
  summary?: ReactNode
  aside?: ReactNode
  map: ReactNode
  footer?: ReactNode
  detail?: ReactNode
  className?: string
}

/**
 * Map-centered explorer: controls on the left, map in the middle, KPIs and
 * ranking on the right (desktop). Tablet and mobile stack around the map.
 */
export function MapExplorerLayout({
  header,
  controls,
  summary,
  aside,
  map,
  footer,
  detail,
  className,
}: MapExplorerLayoutProps) {
  const [filtersOpen, setFiltersOpen] = useState(false)
  const hasRail = Boolean(summary || aside)

  return (
    <div className={cn('flex min-w-0 flex-col gap-3 overflow-x-hidden', className)}>
      {header}

      <div
        className={cn(
          'grid min-w-0 items-start gap-3',
          'grid-cols-1',
          'md:grid-cols-2',
          hasRail
            ? 'lg:grid-cols-[minmax(11.5rem,13.5rem)_minmax(0,1fr)_minmax(15rem,17.5rem)]'
            : 'lg:grid-cols-[minmax(11.5rem,13.5rem)_minmax(0,1fr)]',
        )}
      >
        {controls ? (
          <aside
            className={cn(
              'border-border bg-panel min-w-0 overflow-hidden rounded-sm border p-3',
              'md:col-span-2 lg:col-span-1',
              'lg:sticky lg:top-14 lg:self-start',
            )}
            {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
          >
            <div className="mb-2 flex items-center justify-between md:hidden">
              <span className="text-muted-foreground font-mono text-[10px] tracking-wider uppercase">
                Filtros
              </span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="font-mono text-[10px] uppercase"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
              >
                {filtersOpen ? 'Ocultar' : 'Mostrar'}
              </Button>
            </div>
            <div className={cn(!filtersOpen && 'hidden', 'md:block')}>{controls}</div>
          </aside>
        ) : null}

        <div
          className={cn(
            'min-w-0',
            hasRail ? 'md:col-span-2 lg:col-span-1' : 'md:col-span-2 lg:col-span-1',
            'h-[min(62svh,520px)] md:h-[min(68svh,640px)] lg:h-[min(calc(100svh-11.5rem),780px)]',
          )}
        >
          {map}
        </div>

        {hasRail ? (
          <div
            className={cn(
              'flex min-h-0 min-w-0 flex-col gap-3',
              'md:col-span-2 lg:col-span-1',
              'lg:max-h-[min(calc(100svh-11.5rem),780px)] lg:overflow-y-auto',
            )}
          >
            {summary ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                {summary}
              </div>
            ) : null}
            {aside}
          </div>
        ) : null}
      </div>

      {footer}
      {detail}
    </div>
  )
}
