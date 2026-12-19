import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
} from '@/components/layout/DashboardGrid'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { RemDashboardPanel } from '@/features/economia/components/RemDashboardPanel'
import { RemIndicePanel } from '@/features/economia/components/RemIndicePanel'
import { RemInflacionExpectativasPanel } from '@/features/economia/components/RemInflacionExpectativasPanel'

export function RemPage() {
  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">REM</h1>
          <p className="text-muted-foreground text-xs">
            Relevamiento de Expectativas de Mercado: índice, comparación con la
            inflación observada y detalle del informe.
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <DashboardGrid>
        <DashboardRow>
          <DashboardCell span={12}>
            <RemInflacionExpectativasPanel />
          </DashboardCell>
        </DashboardRow>
        <DashboardRow>
          <DashboardCell span={12}>
            <RemDashboardPanel />
          </DashboardCell>
        </DashboardRow>
        <DashboardRow>
          <DashboardCell span={12}>
            <RemIndicePanel />
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>
    </div>
  )
}
