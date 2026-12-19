import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
} from '@/components/layout/DashboardGrid'
import { FeriadosAnioPanel } from '@/features/sociedad/components/FeriadosAnioPanel'
import { FeriadosBancariosPanel } from '@/features/sociedad/components/FeriadosBancariosPanel'
import { SociedadSubNav } from '@/features/sociedad/components/SociedadSubNav'

export function FeriadosPage() {
  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Feriados</h1>
          <p className="text-muted-foreground text-xs">
            Calendario nacional y feriados bancarios por año.
          </p>
        </div>
        <SociedadSubNav />
      </div>

      <DashboardGrid>
        <DashboardRow>
          <DashboardCell span={12}>
            <FeriadosAnioPanel />
          </DashboardCell>
        </DashboardRow>
        <DashboardRow>
          <DashboardCell span={12}>
            <FeriadosBancariosPanel />
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>
    </div>
  )
}
