import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

export type EmbedPageComponent = LazyExoticComponent<ComponentType>

type PageDef = {
  path: string
  load: () => Promise<{ default: ComponentType }>
}

/**
 * Path → page component map mirroring feature route definitions in
 * each feature's routes.tsx and the overview index route in app/router.tsx.
 * Panels are NOT listed here — any DashboardPanel/MetricCard on the page embeds.
 */
const PAGE_DEFS: PageDef[] = [
  {
    path: '/',
    load: () =>
      import('@/features/overview/OverviewPage').then((m) => ({
        default: m.OverviewPage,
      })),
  },
  {
    path: '/economia',
    load: () =>
      import('@/features/economia/EconomiaDashboardPage').then((m) => ({
        default: m.EconomiaDashboardPage,
      })),
  },
  {
    path: '/economia/inflacion',
    load: () =>
      import('@/features/economia/InflacionPage').then((m) => ({
        default: m.InflacionPage,
      })),
  },
  {
    path: '/economia/rem',
    load: () =>
      import('@/features/economia/RemPage').then((m) => ({
        default: m.RemPage,
      })),
  },
  {
    path: '/economia/tipo-de-cambio',
    load: () =>
      import('@/features/economia/TipoDeCambioPage').then((m) => ({
        default: m.TipoDeCambioPage,
      })),
  },
  {
    path: '/economia/ahorro',
    load: () =>
      import('@/features/economia/AhorroPage').then((m) => ({
        default: m.AhorroPage,
      })),
  },
  {
    path: '/economia/creditos',
    load: () =>
      import('@/features/economia/CreditosPage').then((m) => ({
        default: m.CreditosPage,
      })),
  },
  {
    path: '/economia/fci',
    load: () =>
      import('@/features/economia/FciPage').then((m) => ({
        default: m.FciPage,
      })),
  },
  {
    path: '/economia/mercado',
    load: () =>
      import('@/features/economia/MercadoPage').then((m) => ({
        default: m.MercadoPage,
      })),
  },
  {
    path: '/economia/letras',
    load: () =>
      import('@/features/economia/LetrasPage').then((m) => ({
        default: m.LetrasPage,
      })),
  },
  {
    path: '/economia/riesgo-pais',
    load: () =>
      import('@/features/economia/RiesgoPaisPage').then((m) => ({
        default: m.RiesgoPaisPage,
      })),
  },
  {
    path: '/economia/reservas',
    load: () =>
      import('@/features/economia/ReservasPage').then((m) => ({
        default: m.ReservasPage,
      })),
  },
  {
    path: '/economia/actividad-economica',
    load: () =>
      import('@/features/economia/ActividadEconomicaPage').then((m) => ({
        default: m.ActividadEconomicaPage,
      })),
  },
  {
    path: '/economia/bonos',
    load: () =>
      import('@/features/economia/BonosPage').then((m) => ({
        default: m.BonosPage,
      })),
  },
  {
    path: '/economia/bonos-usd',
    load: () =>
      import('@/features/economia/BonosUsdPage').then((m) => ({
        default: m.BonosUsdPage,
      })),
  },
  {
    path: '/economia/ons',
    load: () =>
      import('@/features/economia/OnsPage').then((m) => ({
        default: m.OnsPage,
      })),
  },
  {
    path: '/economia/cedears',
    load: () =>
      import('@/features/economia/CedearsPage').then((m) => ({
        default: m.CedearsPage,
      })),
  },
  {
    path: '/economia/monetario',
    load: () =>
      import('@/features/economia/MonetarioPage').then((m) => ({
        default: m.MonetarioPage,
      })),
  },
  {
    path: '/gobierno',
    load: () =>
      import('@/features/gobierno/GobiernoDashboardPage').then((m) => ({
        default: m.GobiernoDashboardPage,
      })),
  },
  {
    path: '/gobierno/diputados',
    load: () =>
      import('@/features/gobierno/DiputadosPage').then((m) => ({
        default: m.DiputadosPage,
      })),
  },
  {
    path: '/gobierno/senadores',
    load: () =>
      import('@/features/gobierno/SenadoresPage').then((m) => ({
        default: m.SenadoresPage,
      })),
  },
  {
    path: '/gobierno/votaciones',
    load: () =>
      import('@/features/gobierno/VotacionesPage').then((m) => ({
        default: m.VotacionesPage,
      })),
  },
  {
    path: '/gobierno/presupuesto',
    load: () =>
      import('@/features/gobierno/PresupuestoPage').then((m) => ({
        default: m.PresupuestoPage,
      })),
  },
  {
    path: '/gobierno/presupuesto-nacional',
    load: () =>
      import('@/features/gobierno/PresupuestoNacionalPage').then((m) => ({
        default: m.PresupuestoNacionalPage,
      })),
  },
  {
    path: '/gobierno/ingresos-gastos',
    load: () =>
      import('@/features/gobierno/IngresosGastosPage').then((m) => ({
        default: m.IngresosGastosPage,
      })),
  },
  {
    path: '/gobierno/presidencia',
    load: () =>
      import('@/features/gobierno/PresidenciaPage').then((m) => ({
        default: m.PresidenciaPage,
      })),
  },
  {
    path: '/gobierno/elecciones',
    load: () =>
      import('@/features/gobierno/EleccionesPage').then((m) => ({
        default: m.EleccionesPage,
      })),
  },
  {
    path: '/sociedad',
    load: () =>
      import('@/features/sociedad/SociedadDashboardPage').then((m) => ({
        default: m.SociedadDashboardPage,
      })),
  },
  {
    path: '/sociedad/empleo',
    load: () =>
      import('@/features/sociedad/EmpleoPage').then((m) => ({
        default: m.EmpleoPage,
      })),
  },
  {
    path: '/sociedad/pobreza',
    load: () =>
      import('@/features/sociedad/PobrezaPage').then((m) => ({
        default: m.PobrezaPage,
      })),
  },
  {
    path: '/sociedad/poblacion',
    load: () =>
      import('@/features/sociedad/PoblacionPage').then((m) => ({
        default: m.PoblacionPage,
      })),
  },
  {
    path: '/sociedad/feriados',
    load: () =>
      import('@/features/sociedad/FeriadosPage').then((m) => ({
        default: m.FeriadosPage,
      })),
  },
  {
    path: '/territorio',
    load: () =>
      import('@/features/territorio/TerritorioDashboardPage').then((m) => ({
        default: m.TerritorioDashboardPage,
      })),
  },
  {
    path: '/territorio/provincias',
    load: () =>
      import('@/features/territorio/ProvinciasPage').then((m) => ({
        default: m.ProvinciasPage,
      })),
  },
  {
    path: '/territorio/mapa-fiscal',
    load: () =>
      import('@/features/territorio/MapaFiscalPage').then((m) => ({
        default: m.MapaFiscalPage,
      })),
  },
  {
    path: '/territorio/mapa-gasto',
    load: () =>
      import('@/features/territorio/MapaGastoNacionalPage').then((m) => ({
        default: m.MapaGastoNacionalPage,
      })),
  },
  {
    path: '/territorio/delitos',
    load: () =>
      import('@/features/territorio/DelitosPage').then((m) => ({
        default: m.DelitosPage,
      })),
  },
  {
    path: '/datos',
    load: () =>
      import('@/features/datasets/DatasetsPage').then((m) => ({
        default: m.DatasetsPage,
      })),
  },
]

const lazyByPath = new Map<string, EmbedPageComponent>(
  PAGE_DEFS.map((d) => [d.path, lazy(d.load)]),
)

/** Normalize pathname for lookup (`/` kept; no trailing slash otherwise). */
export function normalizeEmbedPath(path: string): string {
  if (!path || path === '/') return '/'
  const withSlash = path.startsWith('/') ? path : `/${path}`
  return withSlash.replace(/\/+$/, '') || '/'
}

/**
 * Resolve the page component for an embed `path` query.
 * Supports static routes plus `/datos/:dataset`.
 */
export function resolveEmbedPage(path: string): EmbedPageComponent | null {
  const normalized = normalizeEmbedPath(path)
  const exact = lazyByPath.get(normalized)
  if (exact) return exact

  const datosMatch = normalized.match(/^\/datos\/([^/]+)$/)
  if (!datosMatch) return null

  const datasetId = decodeURIComponent(datosMatch[1]!)
  return lazy(() =>
    import('@/features/datasets/DatasetDetailPage').then((m) => ({
      default: function DatasetDetailEmbed() {
        return <m.DatasetDetailPage datasetId={datasetId} />
      },
    })),
  )
}

export function listEmbedPagePaths(): string[] {
  return PAGE_DEFS.map((d) => d.path)
}
