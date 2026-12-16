import {
  createRoute,
  lazyRouteComponent,
  type AnyRoute,
} from '@tanstack/react-router'
import { z } from 'zod'

const embedSearchSchema = z.object({
  path: z.string().optional().catch(undefined),
  panel: z.string().optional().catch(undefined),
  theme: z.enum(['light', 'dark', 'auto']).optional().catch(undefined),
  /** Optional; only honored by panels that already read range from URL/state. */
  range: z.enum(['1M', '6M', '1A', '5A', '10A', 'MAX']).optional().catch(undefined),
})

/** Embed routes live outside the main app shell (no top nav). */
export function createEmbedRoutes(parent: AnyRoute) {
  return [
    createRoute({
      getParentRoute: () => parent,
      path: '/embed',
      validateSearch: (search) => embedSearchSchema.parse(search),
      component: lazyRouteComponent(
        () => import('@/features/embed/EmbedPage'),
        'EmbedPage',
      ),
    }),
  ]
}
