import { Link } from '@tanstack/react-router'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { useIngresosGastos } from '@/hooks/gobierno'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

interface FiscalFlowSummaryProps {
  /** Compact card for dashboard / presupuesto rows. */
  className?: string
}

export function FiscalFlowSummary({ className }: FiscalFlowSummaryProps) {
  const flow = useIngresosGastos()
  const t = flow.data?.totals
  const fin = t?.resultadoFinanciero
  const isSurplus = (fin?.usdBillions ?? 0) >= 0

  return (
    <DashboardPanel
      className={className}
      title="Ingresos y gastos · 12m"
      description={
        flow.data
          ? `${flow.data.windowLabel} · USD corrientes (CCL)`
          : 'SPN base caja · IMIG'
      }
      loading={flow.isLoading}
      error={flow.isError ? 'No se pudo cargar el flujo fiscal IMIG' : null}
      empty={!flow.isLoading && !flow.isError && !flow.data}
      sourceName="datos.gob.ar"
      sourceUrl="https://apis.datos.gob.ar/series/api/series/"
      updatedAt={flow.data?.updatedAt}
      actions={
        <Link
          to="/gobierno/ingresos-gastos"
          className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
        >
          Flujo
        </Link>
      }
    >
      {t && fin ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
            <div>
              <div className="text-muted-foreground text-[9px] tracking-wider uppercase">
                Ingresos
              </div>
              <div>
                {formatNumber(t.ingresos.usdBillions, { maximumFractionDigits: 1 })} USDb
              </div>
              <div className="text-muted-foreground text-[10px]">
                {formatNumber(t.ingresos.pctPbi, { maximumFractionDigits: 1 })}% PBI
              </div>
            </div>
            <div>
              <div className="text-muted-foreground text-[9px] tracking-wider uppercase">
                Gastos
              </div>
              <div>
                {formatNumber(t.gastos.usdBillions, { maximumFractionDigits: 1 })} USDb
              </div>
              <div className="text-muted-foreground text-[10px]">
                {formatNumber(t.gastos.pctPbi, { maximumFractionDigits: 1 })}% PBI
              </div>
            </div>
          </div>
          <div
            className={cn(
              'border-border border-t pt-2 font-mono text-sm font-semibold tabular-nums',
              isSurplus
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400',
            )}
          >
            {isSurplus ? 'Superávit' : 'Déficit'}{' '}
            {isSurplus ? '+' : '−'}
            {formatNumber(Math.abs(fin.usdBillions), { maximumFractionDigits: 1 })} USDb
            <span className="text-muted-foreground ml-1 text-[10px] font-normal">
              ({formatNumber(Math.abs(fin.pctPbi), { maximumFractionDigits: 1 })}% PBI)
            </span>
          </div>
        </div>
      ) : null}
    </DashboardPanel>
  )
}
