import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
} from '@/components/layout/DashboardGrid'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { PrestamosPersonalesBcraPanel } from '@/features/economia/components/PrestamosPersonalesBcraPanel'
import { PrestamosPersonalesPanel } from '@/features/economia/components/PrestamosPersonalesPanel'

export function CreditosPage() {
  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Créditos</h1>
          <p className="text-muted-foreground text-xs">
            Préstamos personales publicados por entidades y el catálogo de tasas máximas.
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <DashboardGrid>
        <DashboardRow>
          <DashboardCell span={12}>
            <PrestamosPersonalesPanel />
          </DashboardCell>
        </DashboardRow>
        <DashboardRow>
          <DashboardCell span={12}>
            <PrestamosPersonalesBcraPanel />
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>
    </div>
  )
}
