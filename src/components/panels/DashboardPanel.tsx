import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useRouterState } from '@tanstack/react-router'
import {
  DashboardPanelHeader,
  type PanelTab,
} from '@/components/panels/DashboardPanelHeader'
import { DashboardPanelContent } from '@/components/panels/DashboardPanelContent'
import {
  PanelContextMenuShell,
  PanelMoreButton,
  usePanelShareHandlers,
} from '@/components/panels/PanelShareMenu'
import { DataSourceBadge } from '@/components/metadata/DataSourceBadge'
import { LastUpdated } from '@/components/metadata/LastUpdated'
import { EmbedDialog } from '@/features/embed/EmbedDialog'
import { useEmbedMode } from '@/features/embed/EmbedModeContext'
import { useResolvedPanelKey } from '@/features/embed/PanelKeyContext'
import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'
import { cn } from '@/lib/utils'

export interface PanelSource {
  name: string
  url?: string
}

interface DashboardPanelProps {
  title: string
  description?: string
  children?: ReactNode
  className?: string
  contentClassName?: string
  loading?: boolean
  error?: string | null
  empty?: boolean
  emptyMessage?: string
  tabs?: PanelTab[]
  activeTab?: string
  onTabChange?: (id: string) => void
  actions?: ReactNode
  onCopy?: () => void
  onExpand?: () => void
  sourceName?: string
  sourceUrl?: string
  /** When set, renders multiple source badges (takes precedence over sourceName). */
  sources?: PanelSource[]
  updatedAt?: string | Date
  updatedAtLabel?: string
  updatedAtShowTime?: boolean
  updatedAtPattern?: string
  footer?: ReactNode
  /**
   * Stable embed key. Defaults to a slug of `title`; set explicitly when two
   * panels on the same page would share a slug.
   */
  panelKey?: string
  /** Disable capture/share context menu (rare). */
  disableShare?: boolean
}

export function DashboardPanel({
  title,
  description,
  children,
  className,
  contentClassName,
  loading,
  error,
  empty,
  emptyMessage,
  tabs,
  activeTab,
  onTabChange,
  actions,
  onCopy,
  onExpand,
  sourceName,
  sourceUrl,
  sources,
  updatedAt,
  updatedAtLabel,
  updatedAtShowTime,
  updatedAtPattern,
  footer,
  panelKey: panelKeyProp,
  disableShare = false,
}: DashboardPanelProps) {
  const panelRef = useRef<HTMLElement>(null)
  const [embedOpen, setEmbedOpen] = useState(false)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const embedPath = pathname.startsWith('/embed') ? '/' : pathname
  const resolvedKey = useResolvedPanelKey(panelKeyProp, title)
  const embedMode = useEmbedMode()
  const isEmbedTarget =
    Boolean(embedMode) && embedMode!.targetPanel === resolvedKey

  useLayoutEffect(() => {
    if (isEmbedTarget) embedMode?.markFound()
  }, [isEmbedTarget, embedMode])

  const badgeSources = useMemo(
    () =>
      sources && sources.length > 0
        ? sources
        : sourceName
          ? [{ name: sourceName, url: sourceUrl }]
          : [],
    [sources, sourceName, sourceUrl],
  )
  const showFooter = Boolean(footer || badgeSources.length > 0 || updatedAt)
  const sourceNames = useMemo(
    () => badgeSources.map((s) => s.name),
    [badgeSources],
  )

  const inEmbed = Boolean(embedMode)
  const shareDisabled = disableShare || inEmbed

  const handlers = usePanelShareHandlers({
    title,
    sourceNames,
    path: embedPath,
    panelKey: resolvedKey,
    panelRef,
    onOpenEmbed: () => setEmbedOpen(true),
    showEmbed: true,
  })

  const headerActions = shareDisabled ? (
    actions
  ) : (
    <>
      {actions ? <span {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}>{actions}</span> : null}
      <PanelMoreButton handlers={handlers} />
    </>
  )

  const panel = (
    <section
      ref={panelRef}
      data-panel-key={resolvedKey}
      className={cn(
        'bg-panel border-border flex h-full min-h-0 flex-col overflow-hidden rounded-sm border',
        className,
      )}
    >
      <DashboardPanelHeader
        title={title}
        description={description}
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={onTabChange}
        actions={headerActions}
        onCopy={onCopy}
        onExpand={onExpand}
        tabsExcludeCapture
      />
      <DashboardPanelContent
        className={cn('min-h-0 flex-1', contentClassName)}
        loading={loading}
        error={error}
        empty={empty}
        emptyMessage={emptyMessage}
      >
        {children}
      </DashboardPanelContent>
      {showFooter ? (
        <footer className="text-muted-foreground flex items-center justify-between gap-2 border-t px-2 py-1">
          {footer ?? (
            <>
              <div className="flex min-w-0 flex-wrap items-center gap-1">
                {badgeSources.length > 0 ? (
                  badgeSources.map((s) => (
                    <DataSourceBadge key={s.name} name={s.name} url={s.url} />
                  ))
                ) : (
                  <span />
                )}
              </div>
              {updatedAt ? (
                <LastUpdated
                  date={updatedAt}
                  label={updatedAtLabel}
                  showTime={updatedAtShowTime}
                  pattern={updatedAtPattern}
                />
              ) : null}
            </>
          )}
        </footer>
      ) : null}
    </section>
  )

  const withShare = shareDisabled ? (
    panel
  ) : (
    <PanelContextMenuShell handlers={handlers}>{panel}</PanelContextMenuShell>
  )

  const node = (
    <>
      {withShare}
      {!shareDisabled ? (
        <EmbedDialog
          open={embedOpen}
          onOpenChange={setEmbedOpen}
          path={embedPath}
          panelKey={resolvedKey}
          title={title}
        />
      ) : null}
    </>
  )

  if (isEmbedTarget && embedMode?.portalRoot) {
    return createPortal(
      <div className="flex w-full flex-col">{panel}</div>,
      embedMode.portalRoot,
    )
  }

  return node
}
