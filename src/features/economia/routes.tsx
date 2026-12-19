import { createRoute, lazyRouteComponent, type AnyRoute } from '@tanstack/react-router'

/** Routes owned by the Economía feature. Register every /economia/* route here. */
export function createEconomiaRoutes(parent: AnyRoute) {
  return [
    createRoute({
      getParentRoute: () => parent,
      path: '/economia',
      component: lazyRouteComponent(
        () => import('@/features/economia/EconomiaDashboardPage'),
        'EconomiaDashboardPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/inflacion',
      component: lazyRouteComponent(
        () => import('@/features/economia/InflacionPage'),
        'InflacionPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/rem',
      component: lazyRouteComponent(
        () => import('@/features/economia/RemPage'),
        'RemPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/tipo-de-cambio',
      component: lazyRouteComponent(
        () => import('@/features/economia/TipoDeCambioPage'),
        'TipoDeCambioPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/ahorro',
      component: lazyRouteComponent(
        () => import('@/features/economia/AhorroPage'),
        'AhorroPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/creditos',
      component: lazyRouteComponent(
        () => import('@/features/economia/CreditosPage'),
        'CreditosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/fci',
      component: lazyRouteComponent(
        () => import('@/features/economia/FciPage'),
        'FciPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/mercado',
      component: lazyRouteComponent(
        () => import('@/features/economia/MercadoPage'),
        'MercadoPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/letras',
      component: lazyRouteComponent(
        () => import('@/features/economia/LetrasPage'),
        'LetrasPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/riesgo-pais',
      component: lazyRouteComponent(
        () => import('@/features/economia/RiesgoPaisPage'),
        'RiesgoPaisPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/reservas',
      component: lazyRouteComponent(
        () => import('@/features/economia/ReservasPage'),
        'ReservasPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/actividad-economica',
      component: lazyRouteComponent(
        () => import('@/features/economia/ActividadEconomicaPage'),
        'ActividadEconomicaPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/bonos',
      component: lazyRouteComponent(
        () => import('@/features/economia/BonosPage'),
        'BonosPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/bonos-usd',
      component: lazyRouteComponent(
        () => import('@/features/economia/BonosUsdPage'),
        'BonosUsdPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/ons',
      component: lazyRouteComponent(
        () => import('@/features/economia/OnsPage'),
        'OnsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/cedears',
      component: lazyRouteComponent(
        () => import('@/features/economia/CedearsPage'),
        'CedearsPage',
      ),
    }),
    createRoute({
      getParentRoute: () => parent,
      path: '/economia/monetario',
      component: lazyRouteComponent(
        () => import('@/features/economia/MonetarioPage'),
        'MonetarioPage',
      ),
    }),
  ]
}
