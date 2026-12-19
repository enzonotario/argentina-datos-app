import { createRoute, lazyRouteComponent, type AnyRoute } from '@tanstack/react-router'

/** Routes owned by the Sociedad feature. Register every /sociedad route here. */
export function createSociedadRoutes(parent: AnyRoute) {
  const index = createRoute({
    getParentRoute: () => parent,
    path: '/sociedad',
    component: lazyRouteComponent(
      () => import('@/features/sociedad/SociedadDashboardPage'),
      'SociedadDashboardPage',
    ),
  })
  const empleo = createRoute({
    getParentRoute: () => parent,
    path: '/sociedad/empleo',
    component: lazyRouteComponent(
      () => import('@/features/sociedad/EmpleoPage'),
      'EmpleoPage',
    ),
  })
  const pobreza = createRoute({
    getParentRoute: () => parent,
    path: '/sociedad/pobreza',
    component: lazyRouteComponent(
      () => import('@/features/sociedad/PobrezaPage'),
      'PobrezaPage',
    ),
  })
  const poblacion = createRoute({
    getParentRoute: () => parent,
    path: '/sociedad/poblacion',
    component: lazyRouteComponent(
      () => import('@/features/sociedad/PoblacionPage'),
      'PoblacionPage',
    ),
  })
  const feriados = createRoute({
    getParentRoute: () => parent,
    path: '/sociedad/feriados',
    component: lazyRouteComponent(
      () => import('@/features/sociedad/FeriadosPage'),
      'FeriadosPage',
    ),
  })
  return [index, empleo, pobreza, poblacion, feriados]
}
