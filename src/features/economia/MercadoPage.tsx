import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
} from '@/components/layout/DashboardGrid'
import { BrokersComisionesPanel } from '@/features/economia/components/BrokersComisionesPanel'
import { CobrosComisionesPanel } from '@/features/economia/components/CobrosComisionesPanel'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { FalPanel } from '@/features/economia/components/FalPanel'
import { McpPanel } from '@/features/economia/components/McpPanel'

export function MercadoPage() {
  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Mercado</h1>
          <p className="text-muted-foreground text-xs">
            Comisiones de brokers y cobros, fondo de asistencia laboral y proveedores MCP.
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <DashboardGrid>
        <DashboardRow>
          <DashboardCell span={12}>
            <BrokersComisionesPanel />
          </DashboardCell>
        </DashboardRow>
        <DashboardRow>
          <DashboardCell span={12}>
            <CobrosComisionesPanel />
          </DashboardCell>
        </DashboardRow>
        <DashboardRow>
          <DashboardCell span={7}>
            <FalPanel />
          </DashboardCell>
          <DashboardCell span={5}>
            <McpPanel />
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>
    </div>
  )
}
