export { clearOgFetchCache } from '@/features/og/cache'
export { renderOgMarkup } from '@/features/og/markup'
export { OG_SPECS, specForRoute, specsForRoute } from '@/features/og/og-specs'
export { resolveOgForRoute } from '@/features/og/resolve-card'
export { resolveTilesForRoute, warmSharedOgData } from '@/features/og/resolve'
export type {
  OgCard,
  OgKind,
  OgPageMeta,
  OgPageSpec,
  OgRenderOptions,
  OgResolved,
  OgTile,
  OgTileSpec,
} from '@/features/og/types'

/** Build-date label in America/Argentina/Buenos_Aires (es-AR). */
export function formatOgBuildDate(date = new Date()): string {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}
