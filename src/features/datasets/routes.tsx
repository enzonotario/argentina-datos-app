import { createRoute, lazyRouteComponent, type AnyRoute } from '@tanstack/react-router'

/** Routes owned by the Datasets feature. Register every /datos route here. */
export function createDatasetsRoutes(parent: AnyRoute) {
  const index = createRoute({
    getParentRoute: () => parent,
    path: '/datos',
    component: lazyRouteComponent(
      () => import('@/features/datasets/DatasetsPage'),
      'DatasetsPage',
    ),
  })
  const detail = createRoute({
    getParentRoute: () => parent,
    path: '/datos/$dataset',
    component: lazyRouteComponent(
      () => import('@/features/datasets/DatasetDetailPage'),
      'DatasetDetailPage',
    ),
  })
  return [index, detail]
}
