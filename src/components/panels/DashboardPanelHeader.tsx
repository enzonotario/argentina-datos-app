import { Copy, Maximize2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { Button } from '@/components/ui/button'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { cn } from '@/lib/utils'

export interface PanelTab {
  id: string
  label: string
}

interface DashboardPanelHeaderProps {
  title: string
  description?: string
  tabs?: PanelTab[]
  activeTab?: string
  onTabChange?: (id: string) => void
  actions?: ReactNode
  onCopy?: () => void
  onExpand?: () => void
  className?: string
  /** Exclude range tabs from PNG capture. */
  tabsExcludeCapture?: boolean
}

export function DashboardPanelHeader({
  title,
  description,
  tabs,
  activeTab,
  onTabChange,
  actions,
  onCopy,
  onExpand,
  className,
  tabsExcludeCapture = false,
}: DashboardPanelHeaderProps) {
  return (
    <div
      className={cn(
        'bg-panel-header flex items-center gap-2 border-b px-2 py-1.5',
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-mono text-[10px] font-medium tracking-wider uppercase">
            <GlossaryText text={title} />
          </h2>
          {tabs && tabs.length > 0 ? (
            <div
              role="tablist"
              aria-label={title}
              className="flex items-center gap-0.5 rounded border px-0.5 py-0.5"
              {...(tabsExcludeCapture ? { [CAPTURE_EXCLUDE_ATTR]: '' } : {})}
            >
              {tabs.map((tab, index) => {
                const active = (activeTab ?? tabs[0]?.id) === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onTabChange?.(tab.id)}
                    className={cn(
                      'font-mono text-[10px] tracking-wide uppercase',
                      'rounded px-1.5 py-0.5 transition-colors',
                      active
                        ? 'bg-muted text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {index > 0 ? (
                      <span className="text-muted-foreground/50 mr-1.5 hidden">|</span>
                    ) : null}
                    {tab.label}
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>
        {description ? (
          <p className="text-muted-foreground mt-0.5 truncate text-[10px]">
            <GlossaryText text={description} />
          </p>
        ) : null}
      </div>

      <div
        className="flex shrink-0 items-center gap-0.5"
        {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
      >
        {actions}
        {onCopy ? (
          <Button variant="ghost" size="icon-xs" onClick={onCopy} aria-label="Copiar">
            <Copy />
          </Button>
        ) : null}
        {onExpand ? (
          <Button variant="ghost" size="icon-xs" onClick={onExpand} aria-label="Expandir">
            <Maximize2 />
          </Button>
        ) : null}
      </div>
    </div>
  )
}
