import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
} from '@tanstack/react-router'
import { RootLayout } from '@/app/root-layout'
import { createDatasetsRoutes } from '@/features/datasets/routes'
import { createEconomiaRoutes } from '@/features/economia/routes'
import { createEmbedRoutes } from '@/features/embed/routes'
import { createGobiernoRoutes } from '@/features/gobierno/routes'
import { createSociedadRoutes } from '@/features/sociedad/routes'
import { createTerritorioRoutes } from '@/features/territorio/routes'

const rootRoute = createRootRoute({
  component: RootLayout,
  validateSearch: (search: Record<string, unknown>): { panel?: string } => {
    if (typeof search.panel !== 'string' || search.panel.length === 0) return {}
    return { panel: search.panel }
  },
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: lazyRouteComponent(
    () => import('@/features/overview/OverviewPage'),
    'OverviewPage',
  ),
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  ...createEconomiaRoutes(rootRoute),
  ...createGobiernoRoutes(rootRoute),
  ...createSociedadRoutes(rootRoute),
  ...createTerritorioRoutes(rootRoute),
  ...createDatasetsRoutes(rootRoute),
  ...createEmbedRoutes(rootRoute),
])

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
