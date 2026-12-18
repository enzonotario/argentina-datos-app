import { cn } from '@/lib/utils'

export interface SegmentedTab {
  id: string
  label: string
}

interface SegmentedTabsProps {
  tabs: SegmentedTab[]
  value: string
  onChange: (id: string) => void
  className?: string
  'aria-label'?: string
}

/** Segmented control: `ARG SOVS | ARG CORPS` */
export function SegmentedTabs({
  tabs,
  value,
  onChange,
  className,
  'aria-label': ariaLabel,
}: SegmentedTabsProps) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-0 font-mono text-[10px] tracking-wide uppercase',
        className,
      )}
    >
      {tabs.map((tab, index) => {
        const active = tab.id === value
        return (
          <span key={tab.id} className="inline-flex items-center">
            {index > 0 ? (
              <span className="text-muted-foreground/40 mx-1" aria-hidden>
                |
              </span>
            ) : null}
            <button
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={cn(
                'px-0.5 transition-colors',
                active
                  ? 'text-foreground font-medium'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          </span>
        )
      })}
    </div>
  )
}
