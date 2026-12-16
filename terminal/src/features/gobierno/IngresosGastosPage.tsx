import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
} from '@/components/layout/DashboardGrid'
import { FiscalFlowPanel } from '@/features/gobierno/components/FiscalFlowPanel'
import { GobiernoSubnav } from '@/features/gobierno/components/GobiernoSubnav'
import { useIngresosGastos } from '@/hooks/gobierno'
import { formatDate } from '@/lib/format'

export function IngresosGastosPage() {
  const flow = useIngresosGastos(null)

  return (
    <div className="space-y-3">
      <GobiernoSubnav />

      <DashboardGrid>
        <DashboardRow>
          <DashboardCell span={12}>
            <FiscalFlowPanel />
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>

      {flow.data ? (
        <p className="text-muted-foreground font-mono text-[10px]">
          Ventana {flow.data.windowLabel} · actualizado{' '}
          {formatDate(flow.data.updatedAt, 'MMM yyyy')} · check financiero{' '}
          {flow.data.sanityCheck.ok ? 'OK' : 'DESVÍO'}
        </p>
      ) : null}
    </div>
  )
}
