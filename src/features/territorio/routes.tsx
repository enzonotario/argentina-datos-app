import { createRoute, lazyRouteComponent, type AnyRoute } from '@tanstack/react-router'

/** Routes owned by the Territorio feature. Register every /territorio route here. */
export function createTerritorioRoutes(parent: AnyRoute) {
  const index = createRoute({
    getParentRoute: () => parent,
    path: '/territorio',
    component: lazyRouteComponent(
      () => import('@/features/territorio/TerritorioDashboardPage'),
      'TerritorioDashboardPage',
    ),
  })
  const provincias = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/provincias',
    component: lazyRouteComponent(
      () => import('@/features/territorio/ProvinciasPage'),
      'ProvinciasPage',
    ),
  })
  const mapaFiscal = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/mapa-fiscal',
    component: lazyRouteComponent(
      () => import('@/features/territorio/MapaFiscalPage'),
      'MapaFiscalPage',
    ),
  })
  const mapaGasto = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/mapa-gasto',
    component: lazyRouteComponent(
      () => import('@/features/territorio/MapaGastoNacionalPage'),
      'MapaGastoNacionalPage',
    ),
  })
  const delitos = createRoute({
    getParentRoute: () => parent,
    path: '/territorio/delitos',
    component: lazyRouteComponent(
      () => import('@/features/territorio/DelitosPage'),
      'DelitosPage',
    ),
  })
  return [index, provincias, mapaFiscal, mapaGasto, delitos]
}
