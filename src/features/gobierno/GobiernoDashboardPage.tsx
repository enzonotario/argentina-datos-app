import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import { Landmark, Scale, Vote } from 'lucide-react'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { MetricCard } from '@/components/metrics/MetricCard'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { PersonAvatar } from '@/components/PersonAvatar'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { EventosPresidencialesPanel } from '@/features/gobierno/components/EventosPresidencialesPanel'
import { FiscalFlowSummary } from '@/features/gobierno/components/FiscalFlowSummary'
import { GobiernoSubnav } from '@/features/gobierno/components/GobiernoSubnav'
import { ParliamentChart } from '@/features/gobierno/components/ParliamentChart'
import { VotesTable } from '@/features/gobierno/components/VotesTable'
import {
  useDiputadosBloques,
  usePolymarketArgentina,
  usePolymarketHistories,
  usePresidentes,
  useResultadoFiscal,
  useSenadoBloques,
  useUltimasVotaciones,
} from '@/hooks/gobierno'
import { formatCompact, formatDate } from '@/lib/format'
import { isPersonLabel } from '@/lib/personas'
import { GOBIERNO_SOURCES, joinBloqueNames, topBloques } from '@/services/gobierno'
import {
  changePpOverDays,
  ELECTION_EVENT_SLUG,
  polymarketSource,
} from '@/services/polymarket'
import type { BloqueCount } from '@/types/gobierno'
import type { PolymarketOption } from '@/types/polymarket'

export function GobiernoDashboardPage() {
  const year = new Date().getFullYear()
  const dipBloques = useDiputadosBloques()
  const senBloques = useSenadoBloques()
  const votos = useUltimasVotaciones(15, year)
  const fiscal = useResultadoFiscal()
  const presidentes = usePresidentes()
  const polymarket = usePolymarketArgentina()

  const topDip = topBloques(dipBloques.data?.bloques ?? [])
  const topSen = topBloques(senBloques.data?.bloques ?? [])
  const lastPrimario = fiscal.data?.lastPrimario

  const fiscalFooter = fiscal.isError
    ? 'Error fiscal'
    : lastPrimario
      ? `${formatDate(lastPrimario.date)} · ${fiscal.data?.label}`
      : 'Sin datos'

  const fiscalSeries = fiscal.data
    ? [
        {
          id: 'primario',
          name: 'Resultado primario',
          type: 'bar' as const,
          data: fiscal.data.primario.points.slice(-36),
        },
        {
          id: 'rolling',
          name: 'Primario 12m',
          type: 'line' as const,
          data: fiscal.data.rollingPrimario12m.slice(-36),
        },
      ]
    : []

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div className="space-y-1">
          <h1 className="text-sm font-semibold tracking-tight">Gobierno</h1>
          <p className="text-muted-foreground text-xs">
            Congreso, votaciones y resultado fiscal (IMIG).{' '}
            {presidentes.data?.actual ? (
              <span>
                Presidente: {presidentes.data.actual.nombre} (desde{' '}
                {formatDate(presidentes.data.actual.inicio)})
              </span>
            ) : null}
          </p>
        </div>
        <GobiernoSubnav />
      </div>

      <div className="flex flex-col gap-6">
        <DashboardSection
          title="Congreso"
          description="Cómo se reparten las bancas y qué se votó este año."
          icon={Landmark}
          tone="public"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={3}>
                <TopBloqueCard
                  chamber="Diputados"
                  panelKey="bloque-mayoritario-diputados"
                  top={topDip}
                  total={dipBloques.data?.total}
                  isError={dipBloques.isError}
                  source={GOBIERNO_SOURCES.diputados}
                />
              </DashboardCell>
              <DashboardCell span={3}>
                <TopBloqueCard
                  chamber="Senado"
                  panelKey="bloque-mayoritario-senado"
                  top={topSen}
                  total={senBloques.data?.total}
                  isError={senBloques.isError}
                  source={GOBIERNO_SOURCES.senado}
                />
              </DashboardCell>
              <DashboardCell span={3}>
                <MetricCard
                  label={`Votaciones ${year}`}
                  panelKey="votaciones-anio"
                  value={
                    (votos.diputados?.data?.length ?? 0) +
                    (votos.senado?.data?.length ?? 0)
                  }
                  footer={
                    votos.isError
                      ? 'Error al cargar actas'
                      : votos.updatedAt
                        ? `Última ${formatDate(votos.updatedAt)}`
                        : votos.isLoading
                          ? 'Cargando…'
                          : 'Sin datos del año'
                  }
                  sources={[GOBIERNO_SOURCES.votacionesDiputados]}
                />
              </DashboardCell>
              <DashboardCell span={3}>
                <EleccionesCard
                  leader={polymarket.options[0] ?? null}
                  loading={polymarket.isLoading}
                  error={polymarket.isError}
                />
              </DashboardCell>
            </DashboardRow>

            <DashboardRow>
              <DashboardCell span={6}>
                <DashboardPanel
                  title="Diputados · composición"
                  description="Bancas por bloque (mandatos vigentes)"
                  loading={dipBloques.isLoading}
                  error={dipBloques.isError ? 'No se pudo cargar diputados' : null}
                  empty={
                    !dipBloques.isLoading &&
                    !dipBloques.isError &&
                    !dipBloques.data?.bloques.length
                  }
                  sourceName={dipBloques.data?.source.name}
                  sourceUrl={dipBloques.data?.source.url}
                  updatedAt={dipBloques.data?.updatedAt}
                  actions={
                    <Link
                      to="/gobierno/diputados"
                      className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
                    >
                      Ver
                    </Link>
                  }
                >
                  {dipBloques.data ? (
                    <ParliamentChart bloques={dipBloques.data.bloques} height={190} />
                  ) : null}
                </DashboardPanel>
              </DashboardCell>
              <DashboardCell span={6}>
                <DashboardPanel
                  title="Senado · composición"
                  description="Bloques oficiales del Senado"
                  loading={senBloques.isLoading}
                  error={senBloques.isError ? 'No se pudo cargar senado/bloques' : null}
                  empty={
                    !senBloques.isLoading &&
                    !senBloques.isError &&
                    !senBloques.data?.bloques.length
                  }
                  sourceName={senBloques.data?.source.name}
                  sourceUrl={senBloques.data?.source.url}
                  updatedAt={senBloques.data?.updatedAt}
                  actions={
                    <Link
                      to="/gobierno/senadores"
                      className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
                    >
                      Ver
                    </Link>
                  }
                >
                  {senBloques.data ? (
                    <ParliamentChart bloques={senBloques.data.bloques} height={190} />
                  ) : null}
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>

            <DashboardRow>
              <DashboardCell span={12}>
                <DashboardPanel
                  title="Últimas votaciones"
                  description={`Diputados + Senado · ${year}`}
                  loading={votos.isLoading}
                  error={votos.isError ? votos.error : null}
                  empty={
                    !votos.isLoading && !votos.isError && (votos.data?.length ?? 0) === 0
                  }
                  emptyMessage={`Sin actas publicadas para ${year}`}
                  sourceName="ArgentinaDatos"
                  sourceUrl="https://api.argentinadatos.com/v1/diputados/actas"
                  updatedAt={votos.updatedAt}
                  contentClassName="min-h-0 overflow-auto"
                  actions={
                    <Link
                      to="/gobierno/votaciones"
                      className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
                    >
                      Todas
                    </Link>
                  }
                >
                  <VotesTable data={votos.data ?? []} compact pageSize={10} />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection
          title="Presidencia"
          description="Elecciones y asunciones del Poder Ejecutivo."
          icon={Vote}
          tone="markets"
        >
          <DashboardGrid>
            <DashboardRow>
              <DashboardCell span={12}>
                <EventosPresidencialesPanel height={260} />
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection
          title="Cuentas públicas"
          description="Si el Estado gastó más de lo que recaudó en el último mes."
          icon={Scale}
          tone="risk"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              <DashboardCell span={4}>
                <MetricCard
                  label="Resultado primario · último mes"
                  value={lastPrimario?.value ?? 0}
                  format="compact"
                  unit="M $"
                  footer={fiscalFooter}
                  footerTitle={fiscalFooter}
                  sources={[GOBIERNO_SOURCES.fiscal]}
                />
              </DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={4}>
                <FiscalFlowSummary />
              </DashboardCell>
              <DashboardCell span={8}>
                <DashboardPanel
                  title="Resultado fiscal"
                  description={fiscal.data?.label ?? 'IMIG · base caja'}
                  loading={fiscal.isLoading}
                  error={fiscal.isError ? 'No se pudo cargar series fiscales' : null}
                  empty={
                    !fiscal.isLoading &&
                    !fiscal.isError &&
                    (fiscal.data?.primario.points.length ?? 0) === 0
                  }
                  sourceName={fiscal.data?.source.name}
                  sourceUrl={fiscal.data?.source.url}
                  updatedAt={fiscal.data?.updatedAt}
                  actions={
                    <Link
                      to="/gobierno/presupuesto"
                      className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
                    >
                      Detalle
                    </Link>
                  }
                >
                  {fiscal.data ? (
                    <div className="space-y-2">
                      <div className="text-muted-foreground flex justify-between font-mono text-[10px]">
                        <span>
                          Último primario:{' '}
                          {lastPrimario ? formatCompact(lastPrimario.value) : '—'} M$
                        </span>
                        <span>
                          Financiero:{' '}
                          {fiscal.data.lastFinanciero
                            ? formatCompact(fiscal.data.lastFinanciero.value)
                            : '—'}{' '}
                          M$
                        </span>
                      </div>
                      <TimeSeriesChart series={fiscalSeries} height={180} />
                    </div>
                  ) : null}
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>
      </div>
    </div>
  )
}

function EleccionesCard({
  leader,
  loading,
  error,
}: {
  leader: PolymarketOption | null
  loading: boolean
  error: boolean
}) {
  const leaderOnly = useMemo(() => (leader ? [leader] : []), [leader])
  const history = usePolymarketHistories(leaderOnly)
  const points = history.histories[0]?.points
  const change = leader && points ? changePpOverDays(points, leader.probability, 7) : null

  return (
    <MetricCard
      label="Elecciones 2027 · Polymarket"
      panelKey="elecciones-2027-polymarket"
      value={leader ? Math.round(leader.probability * 1000) / 10 : 0}
      unit="%"
      change={change == null ? undefined : Math.round(change * 10) / 10}
      changeAsPercent={false}
      changeSuffix="pp"
      leading={
        leader && isPersonLabel(leader.label) ? (
          <PersonAvatar name={leader.label} size="sm" />
        ) : undefined
      }
      footer={
        error ? (
          'Error de fuente'
        ) : leader ? (
          <Link
            to="/gobierno/elecciones"
            className="hover:text-foreground inline-flex max-w-full items-center gap-1 underline decoration-dotted underline-offset-2"
          >
            <span className="truncate">Favorito: {leader.label} · ver más</span>
          </Link>
        ) : loading ? (
          'Cargando…'
        ) : (
          'Sin datos'
        )
      }
      footerTitle={leader ? `Favorito: ${leader.label}` : undefined}
      sources={[polymarketSource(ELECTION_EVENT_SLUG)]}
    />
  )
}

function TopBloqueCard({
  chamber,
  panelKey,
  top,
  total,
  isError,
  source,
}: {
  chamber: string
  panelKey: string
  top: BloqueCount[]
  total: number | undefined
  isError: boolean
  source: (typeof GOBIERNO_SOURCES)[keyof typeof GOBIERNO_SOURCES]
}) {
  const tied = top.length > 1
  const names = joinBloqueNames(top)
  const footer = isError
    ? 'Error de fuente'
    : top.length === 0
      ? 'Cargando…'
      : tied
        ? `Empate: ${names} · ${total ?? '—'} total`
        : `${names} · ${total ?? '—'} total`

  return (
    <MetricCard
      label={
        tied
          ? `Bloque mayoritario · ${chamber} · empate (${top.length})`
          : `Bloque mayoritario · ${chamber}`
      }
      panelKey={panelKey}
      value={top[0]?.cantidad ?? 0}
      unit={tied ? 'bancas c/u' : 'bancas'}
      footer={footer}
      footerTitle={footer}
      sources={[source]}
    />
  )
}
