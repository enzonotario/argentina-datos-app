import { useMemo, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { GapBarChart, type GapBarItem } from '@/components/charts/GapBarChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import {
  useCuentasRemuneradasArs,
  useFciComparatasas,
  useInflacionInteranual,
  useInflacionMensual,
  usePlazoFijo,
} from '@/hooks/economia'
import { formatDate, formatNumber } from '@/lib/format'
import {
  AHORRO_ENDPOINTS,
  annualizeMonthlyPercent,
  bestCuentaRemuneradaArs,
  bestMoneyMarket,
  median,
  moneyMarketArsFunds,
  toCuentaRemuneradaArsRows,
  toPlazoFijoRows,
} from '@/services/ahorro'
import { lastFechaValor } from '@/services/economia'

interface TasaRealHoyPanelProps {
  /** Replaces the default link to Ahorro. Pass `null` on that page. */
  actions?: ReactNode
}

function formatSigned(value: number, suffix: string): string {
  const text = formatNumber(Math.abs(value), {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  })
  if (value > 0) return `+${text}${suffix}`
  if (value < 0) return `−${text}${suffix}`
  return `${text}${suffix}`
}

function rateItem(
  label: string,
  value: number | null,
  detail: string,
  tea: number | null,
): GapBarItem | null {
  if (value == null || !Number.isFinite(value)) return null
  const gap = tea == null ? null : value - tea
  const noteTone = gap == null || gap === 0 ? 'muted' : gap > 0 ? 'positive' : 'negative'
  return {
    label,
    value,
    detail,
    note: gap == null ? null : formatSigned(gap, ' pp'),
    noteTone,
    barTone:
      gap == null ? 'neutral' : gap > 0 ? 'positive' : gap < 0 ? 'negative' : 'neutral',
  }
}

/** Annualized savings rates against the latest inflation print. */
export function TasaRealHoyPanel({ actions }: TasaRealHoyPanelProps) {
  const plazoFijoQ = usePlazoFijo()
  const cuentasArsQ = useCuentasRemuneradasArs()
  const fciQ = useFciComparatasas()
  const inflacionQ = useInflacionMensual()
  const inflacionYoYQ = useInflacionInteranual()

  const model = useMemo(() => {
    const pfRows = toPlazoFijoRows(plazoFijoQ.data ?? [])
    const cliente = pfRows
      .map((row) => row.tnaClientes)
      .filter((value): value is number => value != null && Number.isFinite(value))
    const bestTna = cliente.length ? Math.max(...cliente) : null
    const bestRow = pfRows.find((row) => row.tnaClientes === bestTna) ?? null
    const medianTna = median(cliente)
    const cuenta = bestCuentaRemuneradaArs(toCuentaRemuneradaArsRows(cuentasArsQ.data ?? []))
    const moneyMarket = bestMoneyMarket(moneyMarketArsFunds(fciQ.data))
    const mmRate = moneyMarket?.rendimientos?.tnaEstimada
    const monthly = lastFechaValor(inflacionQ.data ?? [])
    const yoy = lastFechaValor(inflacionYoYQ.data ?? [])
    const tea = annualizeMonthlyPercent(monthly?.valor ?? null)

    const items: GapBarItem[] = []
    const best = rateItem(
      'Mejor PF',
      bestTna,
      bestRow ? `TNA clientes · ${bestRow.entidad}` : 'TNA clientes',
      tea,
    )
    const mid = rateItem('Mediana PF', medianTna, 'Mediana de TNA clientes', tea)
    // Same treatment as plazo fijo: the TNA is compared as-is against inflation TEA.
    const billetera = rateItem(
      'Cuenta / billetera',
      cuenta?.tnaPercent ?? null,
      cuenta ? `TNA · ${cuenta.nombre}` : 'TNA',
      tea,
    )
    const mm = rateItem(
      'Money market',
      mmRate != null && Number.isFinite(mmRate) ? mmRate : null,
      moneyMarket ? `TNA estimada · ${moneyMarket.nombre}` : 'TNA estimada',
      tea,
    )
    for (const item of [best, mid, billetera, mm]) {
      if (item) items.push(item)
    }
    if (tea != null) {
      const monthLabel = monthly
        ? `Último mes ${formatNumber(monthly.valor, { maximumFractionDigits: 1 })}% (${formatDate(monthly.fecha)}) llevado a TEA`
        : 'Último mes llevado a TEA'
      items.push({
        label: 'Inflación TEA',
        value: tea,
        detail: monthLabel,
        barTone: 'benchmark',
      })
    }

    const reference =
      yoy && Number.isFinite(yoy.valor)
        ? {
            value: yoy.valor,
            label: `Interanual ${formatNumber(yoy.valor, { maximumFractionDigits: 1 })}%`,
          }
        : null

    const dates = [monthly?.fecha, yoy?.fecha, cuenta?.fecha ?? undefined].filter(
      (date): date is string => Boolean(date),
    )
    dates.sort()

    return { items, reference, updatedAt: dates.at(-1) }
  }, [
    plazoFijoQ.data,
    cuentasArsQ.data,
    fciQ.data,
    inflacionQ.data,
    inflacionYoYQ.data,
  ])

  const queries = [plazoFijoQ, cuentasArsQ, fciQ, inflacionQ, inflacionYoYQ]
  const loading = queries.some((query) => query.isLoading) && model.items.length === 0
  const error =
    model.items.length === 0 && queries.some((query) => query.isError)
      ? 'No se pudieron cargar las tasas'
      : null

  return (
    <DashboardPanel
      title="Tasa real hoy"
      description="Rendimiento de cada opción frente a la inflación del último mes anualizada (TEA). Verde le gana, rojo pierde; la línea es la interanual. Compara TNA (plazo fijo, cuenta remunerada a la vista, money market) contra TEA: es una aproximación."
      loading={loading}
      error={error}
      empty={!loading && !error && model.items.length === 0}
      sourceName="ArgentinaDatos"
      sourceUrl={AHORRO_ENDPOINTS.plazoFijo}
      updatedAt={model.updatedAt}
      actions={
        actions !== undefined ? (
          actions
        ) : (
          <Link
            to="/economia/ahorro"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
          >
            Detalle
          </Link>
        )
      }
    >
      <GapBarChart items={model.items} reference={model.reference} />
    </DashboardPanel>
  )
}
