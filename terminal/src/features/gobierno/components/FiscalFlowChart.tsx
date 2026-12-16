import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { FiscalFlowRow, FiscalFlowTotals } from '@/types/gobierno'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

interface FiscalFlowChartProps {
  ingresos: FiscalFlowRow[]
  gastos: FiscalFlowRow[]
  totals: FiscalFlowTotals
  className?: string
}

/** Presentation-only label overrides (footnotes live in page footer). */
const DISPLAY_LABELS: Record<string, string> = {
  jubilaciones: 'Jubilaciones y pensiones¹',
  asignaciones: 'Asignaciones²',
  otrosGastos: 'Otros gastos³',
}

type Point = { x: number; y: number }

type CurveLayout = {
  left: Point[]
  right: Point[]
  ingresoTarget: Point
  gastoOrigin: Point
  width: number
  height: number
}

function formatUsdB(v: number, digits = 1): string {
  const abs = formatNumber(Math.abs(v), { maximumFractionDigits: digits })
  if (v < 0) return `−${abs}`
  return abs
}

function formatPct(v: number, digits = 1): string {
  const abs = formatNumber(Math.abs(v), { maximumFractionDigits: digits })
  if (v < 0) return `−${abs}%`
  if (v > 0 && digits >= 2) return `${abs}%`
  return `${abs}%`
}

function signedUsd(v: number, digits = 1): string {
  const abs = formatNumber(Math.abs(v), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  if (v > 0) return `+${abs}`
  if (v < 0) return `−${abs}`
  return abs
}

function signedPct(v: number, digits = 2): string {
  const abs = formatNumber(Math.abs(v), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  if (v > 0) return `+${abs}%`
  if (v < 0) return `−${abs}%`
  return `${abs}%`
}

function curvePath(x0: number, y0: number, x1: number, y1: number): string {
  const mx = (x0 + x1) / 2
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${mx.toFixed(1)} ${y0.toFixed(1)}, ${mx.toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`
}

function displayLabel(row: FiscalFlowRow): string {
  return DISPLAY_LABELS[row.id] ?? row.label
}

function FlowRow({
  row,
  maxAbs,
  tone,
  rowRef,
}: {
  row: FiscalFlowRow
  maxAbs: number
  tone: 'ingreso' | 'gasto'
  rowRef?: (el: HTMLDivElement | null) => void
}) {
  const width =
    maxAbs > 0 ? Math.min(100, (Math.abs(row.usdBillions) / maxAbs) * 100) : 0
  const isIngreso = tone === 'ingreso'

  return (
    <div
      ref={rowRef}
      className="flex min-h-12 flex-col justify-center gap-1.5 py-1.5"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-x-3 gap-y-0">
        <div
          className="truncate font-mono text-[15px] leading-tight tracking-tight"
          title={row.label}
        >
          {displayLabel(row)}
        </div>
        <div className="font-mono text-[15px] font-semibold tabular-nums">
          {formatUsdB(row.usdBillions)}
        </div>
        <div className="text-muted-foreground w-[4.25rem] text-right font-mono text-[13px] tabular-nums">
          {formatPct(row.pctPbi)}
        </div>
      </div>
      <div className="bg-muted/50 dark:bg-muted/40 h-1.5 w-full overflow-hidden rounded-[1px]">
        <div
          className={cn(
            'h-full rounded-[1px]',
            isIngreso
              ? 'bg-emerald-600 dark:bg-emerald-500'
              : 'bg-orange-600 dark:bg-orange-500',
          )}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  )
}

function ColumnHeader({
  title,
  tone,
}: {
  title: string
  tone: 'ingreso' | 'gasto'
}) {
  return (
    <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-x-3 border-b border-border/60 pb-2">
      <div
        className={cn(
          'font-mono text-[13px] font-semibold tracking-tight',
          tone === 'ingreso'
            ? 'text-emerald-700 dark:text-emerald-400'
            : 'text-orange-700 dark:text-orange-400',
        )}
      >
        {title}
      </div>
      <div className="text-muted-foreground font-mono text-[11px] tabular-nums">
        USDb
      </div>
      <div className="text-muted-foreground w-[4.25rem] text-right font-mono text-[11px] tabular-nums">
        % PBI
      </div>
    </div>
  )
}

export function FiscalFlowChart({
  ingresos,
  gastos,
  totals,
  className,
}: FiscalFlowChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const leftRowRefs = useRef<(HTMLDivElement | null)[]>([])
  const rightRowRefs = useRef<(HTMLDivElement | null)[]>([])
  const ingresoBarRef = useRef<HTMLDivElement>(null)
  const gastoBarRef = useRef<HTMLDivElement>(null)
  const [curves, setCurves] = useState<CurveLayout | null>(null)

  const maxIngresos = useMemo(() => {
    const vals = ingresos.map((r) => Math.abs(r.usdBillions))
    return Math.max(...vals, 0.1)
  }, [ingresos])

  const maxGastos = useMemo(() => {
    const vals = gastos.map((r) => Math.abs(r.usdBillions))
    return Math.max(...vals, 0.1)
  }, [gastos])

  const fin = totals.resultadoFinanciero
  const isSurplus = fin.usdBillions >= 0

  const measure = useCallback(() => {
    const container = containerRef.current
    if (!container) return

    // Curves only on xl+ (non-stacked) layout; ≤1279 stacks without curves
    if (window.matchMedia('(max-width: 1279px)').matches) {
      setCurves(null)
      return
    }

    const cRect = container.getBoundingClientRect()
    const rel = (el: HTMLElement | null, edge: 'left' | 'right' | 'center') => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      const x =
        edge === 'left'
          ? r.left - cRect.left
          : edge === 'right'
            ? r.right - cRect.left
            : r.left - cRect.left + r.width / 2
      const y = r.top - cRect.top + r.height / 2
      return { x, y }
    }

    const left = leftRowRefs.current
      .map((el) => rel(el, 'right'))
      .filter((p): p is Point => p != null)
    const right = rightRowRefs.current
      .map((el) => rel(el, 'left'))
      .filter((p): p is Point => p != null)

    const ingresoTarget = rel(ingresoBarRef.current, 'left')
    const gastoOrigin = rel(gastoBarRef.current, 'right')

    if (!ingresoTarget || !gastoOrigin || left.length === 0 || right.length === 0) {
      setCurves(null)
      return
    }

    setCurves({
      left,
      right,
      ingresoTarget,
      gastoOrigin,
      width: cRect.width,
      height: cRect.height,
    })
  }, [])

  useLayoutEffect(() => {
    leftRowRefs.current = leftRowRefs.current.slice(0, ingresos.length)
    rightRowRefs.current = rightRowRefs.current.slice(0, gastos.length)
    const id = requestAnimationFrame(() => measure())
    return () => cancelAnimationFrame(id)
  }, [measure, ingresos, gastos, totals])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const ro = new ResizeObserver(() => measure())
    ro.observe(container)
    window.addEventListener('resize', measure)

    // Theme class changes can alter layout metrics slightly
    const mo = new MutationObserver(() => measure())
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style'],
    })

    return () => {
      ro.disconnect()
      mo.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [measure])

  const setLeftRef = (i: number) => (el: HTMLDivElement | null) => {
    leftRowRefs.current[i] = el
  }
  const setRightRef = (i: number) => (el: HTMLDivElement | null) => {
    rightRowRefs.current[i] = el
  }

  return (
    <div className={cn('w-full', className)}>
      <div
        ref={containerRef}
        className="relative grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)_minmax(0,1fr)] xl:gap-x-5 xl:gap-y-0"
      >
        {curves ? (
          <svg
            className="pointer-events-none absolute inset-0 z-0 hidden h-full w-full xl:block"
            width={curves.width}
            height={curves.height}
            viewBox={`0 0 ${curves.width} ${curves.height}`}
            aria-hidden
          >
            {curves.left.map((p, i) => (
              <path
                key={`i-${ingresos[i]?.id ?? i}`}
                d={curvePath(
                  p.x,
                  p.y,
                  curves.ingresoTarget.x,
                  curves.ingresoTarget.y,
                )}
                fill="none"
                stroke="currentColor"
                className="text-emerald-600/55 dark:text-emerald-400/50"
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {curves.right.map((p, i) => (
              <path
                key={`g-${gastos[i]?.id ?? i}`}
                d={curvePath(
                  curves.gastoOrigin.x,
                  curves.gastoOrigin.y,
                  p.x,
                  p.y,
                )}
                fill="none"
                stroke="currentColor"
                className="text-orange-600/55 dark:text-orange-400/50"
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
        ) : null}

        {/* Ingresos */}
        <div className="relative z-10 min-w-0">
          <ColumnHeader title="Ingresos por fuente" tone="ingreso" />
          <div className="space-y-0.5">
            {ingresos.map((row, i) => (
              <FlowRow
                key={row.id}
                row={row}
                maxAbs={maxIngresos}
                tone="ingreso"
                rowRef={setLeftRef(i)}
              />
            ))}
          </div>
        </div>

        {/* Center totals: Ingresos | Superávit | Gastos */}
        <div className="relative z-10 flex flex-col justify-center px-1 py-2">
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)_minmax(0,1fr)] items-start gap-3">
            <div className="min-w-0 pt-6">
              <div className="text-muted-foreground font-mono text-[11px] tracking-wide">
                Ingresos
              </div>
              <div className="mt-1 font-mono text-[32px] leading-none font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatUsdB(totals.ingresos.usdBillions)}
              </div>
              <div className="text-muted-foreground mt-1.5 font-mono text-[12px] tabular-nums">
                {formatPct(totals.ingresos.pctPbi, 2)}
              </div>
              <div
                ref={ingresoBarRef}
                className="mt-3 h-2.5 w-full rounded-[1px] bg-emerald-600 dark:bg-emerald-500"
              />
            </div>

            <div className="min-w-0 text-center">
              <div className="text-foreground font-mono text-[13px] font-medium tracking-tight">
                {isSurplus ? 'Superávit financiero' : 'Déficit financiero'}
              </div>
              <div
                className={cn(
                  'mt-1 font-mono text-[56px] leading-none font-semibold tabular-nums',
                  isSurplus
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-700 dark:text-red-400',
                )}
              >
                {signedUsd(fin.usdBillions)}
              </div>
              <div className="text-muted-foreground mt-1.5 font-mono text-[13px] tabular-nums">
                {signedPct(fin.pctPbi)} del PBI
              </div>

            </div>

            <div className="min-w-0 pt-6 text-right">
              <div className="text-muted-foreground font-mono text-[11px] tracking-wide">
                Gastos
              </div>
              <div className="mt-1 font-mono text-[32px] leading-none font-semibold tabular-nums text-orange-700 dark:text-orange-400">
                {formatUsdB(totals.gastos.usdBillions)}
              </div>
              <div className="text-muted-foreground mt-1.5 font-mono text-[12px] tabular-nums">
                {formatPct(totals.gastos.pctPbi, 2)}
              </div>
              <div
                ref={gastoBarRef}
                className="mt-3 ml-auto h-2.5 w-full rounded-[1px] bg-orange-600 dark:bg-orange-500"
              />
            </div>
          </div>
            <table className="text-muted-foreground mx-auto mt-6 w-full max-w-[22rem] border-t border-border/60 font-mono text-[12px] whitespace-nowrap tabular-nums">
              <tbody>
                <tr>
                  <td className="py-1 text-left">Gasto primario</td>
                  <td className="py-1 text-right">
                    {formatUsdB(totals.gastoPrimario.usdBillions)}
                  </td>
                  <td className="w-16 py-1 text-right">
                    {formatPct(totals.gastoPrimario.pctPbi, 2)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 text-left">
                    {totals.superavitPrimario.usdBillions >= 0
                      ? 'Superávit primario'
                      : 'Déficit primario'}
                  </td>
                  <td className="py-1 text-right">
                    {signedUsd(totals.superavitPrimario.usdBillions)}
                  </td>
                  <td className="py-1 text-right">
                    {signedPct(totals.superavitPrimario.pctPbi)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 text-left">Intereses netos</td>
                  <td className="py-1 text-right">
                    {signedUsd(-totals.interesesNetos.usdBillions)}
                  </td>
                  <td className="py-1 text-right">
                    {signedPct(-totals.interesesNetos.pctPbi)}
                  </td>
                </tr>
              </tbody>
            </table>
        </div>

        {/* Gastos */}
        <div className="relative z-10 min-w-0">
          <ColumnHeader title="Destino del gasto" tone="gasto" />
          <div className="space-y-0.5">
            {gastos.map((row, i) => (
              <FlowRow
                key={row.id}
                row={row}
                maxAbs={maxGastos}
                tone="gasto"
                rowRef={setRightRef(i)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
