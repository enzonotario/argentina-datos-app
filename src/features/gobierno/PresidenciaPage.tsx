import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { ConfianzaGobiernoPanel } from '@/features/gobierno/components/ConfianzaGobiernoPanel'
import { ConfianzaGobiernoUltimoCard } from '@/features/gobierno/components/ConfianzaGobiernoUltimoCard'
import { GobiernoSubnav } from '@/features/gobierno/components/GobiernoSubnav'
import { PresidentesPanel } from '@/features/gobierno/components/PresidentesPanel'

export function PresidenciaPage() {
  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Presidencia</h1>
          <p className="text-muted-foreground text-xs">
            Mandatos, eventos del Poder Ejecutivo e índice de confianza en el gobierno.
          </p>
        </div>
        <GobiernoSubnav />
      </div>

      <DashboardGrid>
        <DashboardRow height={KPI_ROW_HEIGHT}>
          <DashboardCell span={4}>
            <ConfianzaGobiernoUltimoCard />
          </DashboardCell>
        </DashboardRow>
        <DashboardRow>
          <DashboardCell span={12}>
            <ConfianzaGobiernoPanel />
          </DashboardCell>
        </DashboardRow>
        <DashboardRow>
          <DashboardCell span={12}>
            <PresidentesPanel />
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>
    </div>
  )
}
