import { useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useRouterState } from '@tanstack/react-router'
import { DataSourceBadge } from '@/components/metadata/DataSourceBadge'
import { MetricChange } from '@/components/metrics/MetricChange'
import {
  MetricSparkline,
  type SparkPoint,
} from '@/components/metrics/MetricSparkline'
import { formatMetricText } from '@/components/metrics/formatMetricText'
import { MetricValue, type MetricFormat } from '@/components/metrics/MetricValue'
import {
  PanelContextMenuShell,
  PanelMoreButton,
  usePanelShareHandlers,
} from '@/components/panels/PanelShareMenu'
import type { PanelSource } from '@/components/panels/DashboardPanel'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { EmbedDialog } from '@/features/embed/EmbedDialog'
import { useEmbedMode } from '@/features/embed/EmbedModeContext'
import { useResolvedPanelKey } from '@/features/embed/PanelKeyContext'
import { cn } from '@/lib/utils'

interface MetricCardProps {
  label: string
  /** Optional leading visual next to the label (e.g. a portrait). */
  leading?: ReactNode
  value: number
  format?: MetricFormat
  currency?: string
  unit?: string
  change?: number
  changeAsPercent?: boolean
  changeAsRatio?: boolean
  /** Absolute change shown next to `change` (e.g. riesgo país in pb). */
  changePoints?: number
  changePointsUnit?: string
  /** Suffix for `change` itself (e.g. `pp` with `changeAsPercent={false}`). */
  changeSuffix?: string
  /** Down is good (e.g. riesgo país): swap positive/negative colors. */
  changeInvert?: boolean
  sparkline?: SparkPoint[]
  footer?: ReactNode
  /** Plain-text tooltip for truncated footer (defaults to label). */
  footerTitle?: string
  /** Latest point older than ~90 days — muted value + discontinuada badge. */
  stale?: boolean
  className?: string
  /**
   * Stable embed key. Defaults to a slug of `label`; set explicitly when two
   * cards on the same page would share a slug.
   */
  panelKey?: string
  /** Data source badges (right side of footer). Also drives share-image source names. */
  sources?: PanelSource[]
  /** @deprecated Prefer `sources` — kept for explicit override of capture footer names. */
  sourceNames?: string[]
  disableShare?: boolean
}

export function MetricCard({
  label,
  leading,
  value,
  format = 'number',
  currency,
  unit,
  change,
  changeAsPercent = true,
  changeAsRatio = false,
  changePoints,
  changePointsUnit = 'pb',
  changeSuffix,
  changeInvert = false,
  sparkline,
  footer,
  footerTitle,
  stale = false,
  className,
  panelKey: panelKeyProp,
  sources,
  sourceNames: sourceNamesProp,
  disableShare = false,
}: MetricCardProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [embedOpen, setEmbedOpen] = useState(false)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const embedPath = pathname.startsWith('/embed') ? '/' : pathname
  const resolvedKey = useResolvedPanelKey(panelKeyProp, label)
  const embedMode = useEmbedMode()
  const isEmbedTarget =
    Boolean(embedMode) && embedMode!.targetPanel === resolvedKey

  useLayoutEffect(() => {
    if (isEmbedTarget) embedMode?.markFound()
  }, [isEmbedTarget, embedMode])

  const badgeSources = useMemo(() => sources ?? [], [sources])
  const sourceNames = useMemo(
    () =>
      sourceNamesProp ??
      (badgeSources.length > 0 ? badgeSources.map((s) => s.name) : undefined),
    [sourceNamesProp, badgeSources],
  )

  const inEmbed = Boolean(embedMode)
  const shareDisabled = disableShare || inEmbed
  const showFooter = Boolean(footer) || badgeSources.length > 0

  const formatSparkValue = useCallback(
    (n: number) => formatMetricText(n, { format, currency, unit }),
    [format, currency, unit],
  )

  const handlers = usePanelShareHandlers({
    title: label,
    sourceNames,
    path: embedPath,
    panelKey: resolvedKey,
    panelRef,
    onOpenEmbed: () => setEmbedOpen(true),
    showEmbed: true,
  })

  const card = (
    <div
      ref={panelRef}
      data-panel-key={resolvedKey}
      className={cn(
        'bg-panel border-border flex h-full min-h-0 flex-col gap-1.5 overflow-hidden rounded-sm border p-2.5',
        stale && 'opacity-75',
        className,
      )}
    >
      <div className="flex min-w-0 items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1.5">
          {leading}
          <div className="text-muted-foreground truncate font-mono text-[10px] tracking-wider uppercase">
            <GlossaryText text={label} />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {stale ? (
            <span
              className="text-muted-foreground shrink-0 rounded-sm border border-dashed px-1 font-mono text-[9px] tracking-wide uppercase"
              title="Último dato con más de 90 días"
            >
              Discontinuada
            </span>
          ) : null}
          {shareDisabled ? null : <PanelMoreButton handlers={handlers} />}
        </div>
      </div>
      <div className="flex min-w-0 items-end justify-between gap-2">
        <MetricValue
          value={value}
          format={format}
          currency={currency}
          unit={unit}
          className={stale ? 'text-muted-foreground' : undefined}
        />
        {typeof change === 'number' && !stale ? (
          <div className="flex shrink-0 items-center gap-1">
            {typeof changePoints === 'number' ? (
              <MetricChange
                value={Math.round(changePoints)}
                asPercent={false}
                suffix={changePointsUnit}
                invert={changeInvert}
              />
            ) : null}
            <MetricChange
              value={change}
              asPercent={changeAsPercent}
              asRatio={changeAsRatio}
              invert={changeInvert}
              suffix={changeSuffix}
            />
          </div>
        ) : null}
      </div>
      {sparkline ? (
        <div className={cn('min-h-0 min-w-0 flex-1 shrink', stale && 'opacity-50')}>
          <MetricSparkline
            data={sparkline}
            height={28}
            formatValue={formatSparkValue}
          />
        </div>
      ) : null}
      {showFooter ? (
        <div className="mt-auto flex min-w-0 shrink-0 items-center gap-1.5">
          {footer ? (
            <div
              className="text-muted-foreground min-w-0 flex-1 truncate font-mono text-[10px] whitespace-nowrap"
              title={
                footerTitle ?? (typeof footer === 'string' ? footer : undefined)
              }
            >
              {footer}
            </div>
          ) : (
            <div className="min-w-0 flex-1" />
          )}
          {badgeSources.length > 0 ? (
            <div
              className="flex shrink-0 items-center gap-1"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.stopPropagation()}
            >
              {badgeSources.map((s, i) => (
                <DataSourceBadge
                  key={`${s.name}-${s.url ?? i}`}
                  name={s.name}
                  url={s.url}
                  size="sm"
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )

  const withShare = shareDisabled ? (
    card
  ) : (
    <PanelContextMenuShell handlers={handlers}>{card}</PanelContextMenuShell>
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
          title={label}
        />
      ) : null}
    </>
  )

  if (isEmbedTarget && embedMode?.portalRoot) {
    return createPortal(
      <div className="flex w-full flex-col">{card}</div>,
      embedMode.portalRoot,
    )
  }

  return node
}
