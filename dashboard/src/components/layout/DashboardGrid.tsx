import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/utils'

/** Sub-row unit for CSS masonry spanning (px). */
export const DASHBOARD_ROW_UNIT = 8
/** Matches gap-2 (0.5rem) used across dashboard panels. */
export const DASHBOARD_GAP = 8

/** Suggested fixed height for KPI strips (px). */
export const KPI_ROW_HEIGHT = 128
/** Suggested fixed height for primary chart rows (px). */
export const CHART_ROW_HEIGHT = 320

interface DashboardGridProps {
  children: ReactNode
  className?: string
}

/** Vertical stack of predefined rows and optional masonry zones. */
export function DashboardGrid({ children, className }: DashboardGridProps) {
  return <div className={cn('flex min-w-0 flex-col gap-2', className)}>{children}</div>
}

interface DashboardRowProps {
  children: ReactNode
  className?: string
  /** Fixed row height (px). Cells stretch to fill. */
  height?: number
}

/**
 * Predefined 12-col row. Cells share the same height (`align-items: stretch`).
 * Prefer this for KPIs, charts, and fixed-length tables.
 */
export function DashboardRow({ children, className, height }: DashboardRowProps) {
  return (
    <div
      className={cn(
        'grid min-w-0 grid-cols-12 items-stretch gap-2',
        // Fixed height only once cells sit on one row (lg). Below that they stack.
        height != null && 'lg:h-(--dashboard-row-h) lg:min-h-(--dashboard-row-h)',
        className,
      )}
      style={
        height != null
          ? ({ '--dashboard-row-h': `${height}px` } as CSSProperties)
          : undefined
      }
    >
      {children}
    </div>
  )
}

const SPAN_LG: Record<number, string> = {
  1: 'lg:col-span-1',
  2: 'lg:col-span-2',
  3: 'lg:col-span-3',
  4: 'lg:col-span-4',
  5: 'lg:col-span-5',
  6: 'lg:col-span-6',
  7: 'lg:col-span-7',
  8: 'lg:col-span-8',
  9: 'lg:col-span-9',
  10: 'lg:col-span-10',
  11: 'lg:col-span-11',
  12: 'lg:col-span-12',
}

function resolveResponsiveSpan(span: number): string {
  const clamped = Math.min(12, Math.max(1, Math.round(span)))
  const md = clamped <= 6 ? 'md:col-span-6' : 'md:col-span-12'
  return cn('col-span-12', md, SPAN_LG[clamped] ?? 'lg:col-span-12')
}

interface DashboardCellProps {
  children: ReactNode
  className?: string
  /** Column span on the 12-col desktop grid (1–12). Mobile=12, tablet=6|12. */
  span?: number
}

/** Cell inside a predefined {@link DashboardRow}. No ResizeObserver. */
export function DashboardCell({ children, className, span = 3 }: DashboardCellProps) {
  return (
    <div
      className={cn(
        'flex min-h-0 min-w-0 flex-col',
        resolveResponsiveSpan(span),
        className,
      )}
    >
      {children}
    </div>
  )
}

interface MasonryZoneProps {
  children: ReactNode
  className?: string
}

/**
 * Opt-in masonry for variable-height content (long legends, lists, side panels).
 * Uses auto-rows + ResizeObserver row spans + dense flow.
 */
export function MasonryZone({ children, className }: MasonryZoneProps) {
  return (
    <div
      className={cn('min-w-0', className)}
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
        gridAutoRows: `${DASHBOARD_ROW_UNIT}px`,
        gridAutoFlow: 'row dense',
        alignItems: 'start',
        columnGap: `${DASHBOARD_GAP}px`,
        rowGap: `${DASHBOARD_GAP}px`,
      }}
    >
      {children}
    </div>
  )
}

interface DashboardGridItemProps {
  children: ReactNode
  className?: string
  /** Desired column span on the 12-col desktop grid (1–12). */
  colSpan?: number
}

function resolveColSpan(desired: number, width: number): number {
  const clamped = Math.min(12, Math.max(1, desired))
  if (width < 640) return 12
  if (width < 1024) return clamped <= 6 ? 6 : 12
  return clamped
}

function spanRows(height: number): number {
  if (height <= 0) return 1
  const unit = DASHBOARD_ROW_UNIT + DASHBOARD_GAP
  return Math.max(1, Math.ceil((height + DASHBOARD_GAP) / unit))
}

/** Masonry item — measures natural height and spans auto-rows. Use inside {@link MasonryZone}. */
export function DashboardGridItem({
  children,
  className,
  colSpan = 3,
}: DashboardGridItemProps) {
  const itemRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const [cols, setCols] = useState(() =>
    typeof window === 'undefined' ? colSpan : resolveColSpan(colSpan, window.innerWidth),
  )
  const [rowSpan, setRowSpan] = useState(1)

  const measure = useCallback(() => {
    const content = contentRef.current
    const item = itemRef.current
    if (!content || !item) return

    const width = item.parentElement?.clientWidth || window.innerWidth
    const nextCols = resolveColSpan(colSpan, width)
    const nextRows = spanRows(content.offsetHeight)

    setCols((prev) => (prev === nextCols ? prev : nextCols))
    setRowSpan((prev) => (prev === nextRows ? prev : nextRows))
  }, [colSpan])

  const scheduleMeasure = useCallback(() => {
    if (rafRef.current != null) return
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      measure()
      requestAnimationFrame(() => measure())
    })
  }, [measure])

  useLayoutEffect(() => {
    measure()
  }, [measure, children, cols])

  useEffect(() => {
    const content = contentRef.current
    const item = itemRef.current
    if (!content || typeof ResizeObserver === 'undefined') return

    const ro = new ResizeObserver(() => scheduleMeasure())
    ro.observe(content)
    if (item?.parentElement) ro.observe(item.parentElement)

    const onWin = () => scheduleMeasure()
    window.addEventListener('resize', onWin)

    const t1 = window.setTimeout(scheduleMeasure, 100)
    const t2 = window.setTimeout(scheduleMeasure, 500)
    const t3 = window.setTimeout(scheduleMeasure, 1500)

    return () => {
      ro.disconnect()
      window.removeEventListener('resize', onWin)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    }
  }, [scheduleMeasure])

  const style: CSSProperties = {
    gridColumn: `span ${cols} / span ${cols}`,
    gridRowEnd: `span ${rowSpan}`,
    alignSelf: 'start',
  }

  return (
    <div ref={itemRef} style={style} className={cn('min-w-0', className)}>
      <div ref={contentRef} className="min-w-0">
        {children}
      </div>
    </div>
  )
}
