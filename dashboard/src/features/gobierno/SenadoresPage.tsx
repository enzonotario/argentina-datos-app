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
import { useSenadoBloques, useSenadoresList } from '@/hooks/gobierno'
import { GOBIERNO_SOURCES } from '@/services/gobierno'

export function SenadoresPage() {
  const bloques = useSenadoBloques()
  const list = useSenadoresList({ activeOnly: true })

  const rows = useMemo<MemberRow[]>(
    () =>
      (list.data ?? []).map((s) => ({
        id: s.id,
        nombre: s.nombre,
        bloque: s.bloque?.trim() || 'Sin bloque',
        provincia: s.provincia?.trim() || '—',
      })),
    [list.data],
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div className="space-y-1">
          <h1 className="text-sm font-semibold tracking-tight">Senadores</h1>
          <p className="text-muted-foreground text-xs">
            Bloques oficiales del Senado y senadores con período legal vigente.
          </p>
        </div>
        <GobiernoSubnav />
      </div>

      <DashboardGrid>
        <DashboardRow>
          <DashboardCell span={5}>
            <DashboardPanel
              title="Composición por bloque"
              description="Fuente: /senado/bloques"
              loading={bloques.isLoading}
              error={bloques.isError ? 'No se pudo cargar /senado/bloques' : null}
              empty={!bloques.isLoading && !bloques.isError && !bloques.data?.bloques.length}
              sourceName={bloques.data?.source.name ?? GOBIERNO_SOURCES.senado.name}
              sourceUrl={bloques.data?.source.url ?? GOBIERNO_SOURCES.senado.url}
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
              description={`${bloques.data?.total ?? '—'} integrantes`}
              loading={bloques.isLoading}
              error={bloques.isError ? 'Error de fuente' : null}
              empty={!bloques.isLoading && !bloques.isError && !bloques.data?.bloques.length}
              sourceName={GOBIERNO_SOURCES.senado.name}
              sourceUrl={GOBIERNO_SOURCES.senado.url}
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
          memberNoun="senadores"
          loading={list.isLoading}
          error={list.isError ? 'No se pudo cargar /senado/senadores' : null}
          sourceName="ArgentinaDatos"
          sourceUrl="https://api.argentinadatos.com/v1/senado/senadores"
          updatedAt={bloques.data?.updatedAt}
        />

        <DashboardRow>
          <DashboardCell span={12}>
            <DashboardPanel
              title="Nómina vigente"
              description="Filtro por bloque / provincia"
              loading={list.isLoading}
              error={list.isError ? 'No se pudo cargar /senado/senadores' : null}
              empty={!list.isLoading && !list.isError && rows.length === 0}
              sourceName="ArgentinaDatos"
              sourceUrl="https://api.argentinadatos.com/v1/senado/senadores"
              updatedAt={bloques.data?.updatedAt}
            >
              <MembersTable data={rows} nombreHeader="Senador/a" />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>
    </div>
  )
}
