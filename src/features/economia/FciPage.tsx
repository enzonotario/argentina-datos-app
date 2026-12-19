import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
} from '@/components/layout/DashboardGrid'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { FciCategoriaPanel } from '@/features/economia/components/FciCategoriaPanel'
import { FciComparatasasPanel } from '@/features/economia/components/FciComparatasasPanel'
import { FciFondoHistoricoPanel } from '@/features/economia/components/FciFondoHistoricoPanel'
import { FciFondosPanel } from '@/features/economia/components/FciFondosPanel'
import { FciMercadoHistoricoPanel } from '@/features/economia/components/FciMercadoHistoricoPanel'

export function FciPage() {
  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">FCI</h1>
          <p className="text-muted-foreground text-xs">
            Fondos comunes de inversión: categorías, patrimonio de la industria, listado e
            histórico de cuotaparte.
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <DashboardGrid>
        <DashboardRow>
          <DashboardCell span={12}>
            <FciCategoriaPanel />
          </DashboardCell>
        </DashboardRow>
        <DashboardRow>
          <DashboardCell span={12}>
            <FciMercadoHistoricoPanel />
          </DashboardCell>
        </DashboardRow>
        <DashboardRow>
          <DashboardCell span={7}>
            <FciFondosPanel />
          </DashboardCell>
          <DashboardCell span={5}>
            <FciFondoHistoricoPanel />
          </DashboardCell>
        </DashboardRow>
        <DashboardRow>
          <DashboardCell span={12}>
            <FciComparatasasPanel />
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>
    </div>
  )
}
