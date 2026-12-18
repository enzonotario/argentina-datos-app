import { useMemo } from 'react'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
} from '@/components/layout/DashboardGrid'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ChamberCompositionPanels } from '@/features/gobierno/components/ChamberCompositionPanels'
import { GobiernoSubnav } from '@/features/gobierno/components/GobiernoSubnav'
import { MembersTable, type MemberRow } from '@/features/gobierno/components/MembersTable'
import { ParliamentChart } from '@/features/gobierno/components/ParliamentChart'
import { useDiputadosBloques, useDiputadosList } from '@/hooks/gobierno'
import { GOBIERNO_SOURCES } from '@/services/gobierno'

export function DiputadosPage() {
  const bloques = useDiputadosBloques()
  const list = useDiputadosList({ activeOnly: true })

  const rows = useMemo<MemberRow[]>(
    () =>
      (list.data ?? []).map((d) => ({
        id: d.id,
        nombre: `${d.apellido}, ${d.nombre}`,
        bloque: d.bloque?.trim() || 'Sin bloque',
        provincia: d.provincia?.trim() || '—',
      })),
    [list.data],
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div className="space-y-1">
          <h1 className="text-sm font-semibold tracking-tight">Diputados</h1>
          <p className="text-muted-foreground text-xs">
            Composición de la Cámara de Diputados por bloque y nómina vigente.
          </p>
        </div>
        <GobiernoSubnav />
      </div>

      <DashboardGrid>
        <DashboardRow>
          <DashboardCell span={5}>
            <DashboardPanel
              title="Composición por bloque"
              description="Mandatos vigentes (cese ≥ hoy)"
              loading={bloques.isLoading}
              error={bloques.isError ? 'No se pudo cargar /diputados/diputados' : null}
              empty={!bloques.isLoading && !bloques.isError && !bloques.data?.bloques.length}
              sourceName={bloques.data?.source.name ?? GOBIERNO_SOURCES.diputados.name}
              sourceUrl={bloques.data?.source.url ?? GOBIERNO_SOURCES.diputados.url}
              updatedAt={bloques.data?.updatedAt}
            >
              {bloques.data ? (
                <ParliamentChart bloques={bloques.data.bloques} height={280} mode="donut" />
              ) : null}
            </DashboardPanel>
          </DashboardCell>
          <DashboardCell span={7}>
            <DashboardPanel
              title="Bancas por bloque"
              description={`${bloques.data?.total ?? '—'} diputados activos`}
              loading={bloques.isLoading}
              error={bloques.isError ? 'Error de fuente' : null}
              empty={!bloques.isLoading && !bloques.isError && !bloques.data?.bloques.length}
              sourceName={GOBIERNO_SOURCES.diputados.name}
              sourceUrl={GOBIERNO_SOURCES.diputados.url}
              updatedAt={bloques.data?.updatedAt}
            >
              {bloques.data ? (
                <ParliamentChart bloques={bloques.data.bloques} height={280} mode="bar" />
              ) : null}
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <ChamberCompositionPanels
          members={rows}
          memberNoun="diputados"
          loading={list.isLoading}
          error={list.isError ? 'No se pudo cargar la nómina de diputados' : null}
          sourceName={GOBIERNO_SOURCES.diputados.name}
          sourceUrl={GOBIERNO_SOURCES.diputados.url}
          updatedAt={bloques.data?.updatedAt}
        />

        <DashboardRow>
          <DashboardCell span={12}>
            <DashboardPanel
              title="Nómina"
              description="Filtro por bloque / provincia"
              loading={list.isLoading}
              error={list.isError ? 'No se pudo cargar la nómina de diputados' : null}
              empty={!list.isLoading && !list.isError && rows.length === 0}
              sourceName={GOBIERNO_SOURCES.diputados.name}
              sourceUrl={GOBIERNO_SOURCES.diputados.url}
              updatedAt={bloques.data?.updatedAt}
            >
              <MembersTable data={rows} nombreHeader="Diputado/a" />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>
    </div>
  )
}
