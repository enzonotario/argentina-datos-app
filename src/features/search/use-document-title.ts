import { useEffect } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { SEARCH_INDEX } from '@/features/search/search-index'
import { trackPageView } from '@/lib/analytics'

const SITE_NAME = 'ArgentinaDatos Dashboard'

const TITLE_BY_PATH = new Map<string, string>()
for (const entry of SEARCH_INDEX) {
  if (
    (entry.kind === 'page' || entry.kind === 'dataset') &&
    !TITLE_BY_PATH.has(entry.path)
  ) {
    TITLE_BY_PATH.set(entry.path, entry.title)
  }
}

/**
 * Keeps `document.title` in sync with the route (same format as the prerendered shells)
 * and sends the GA page view once the title is correct.
 */
export function useDocumentTitle() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  useEffect(() => {
    const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
    const title = normalized === '/' ? undefined : TITLE_BY_PATH.get(normalized)
    document.title = title ? `${title} · ${SITE_NAME}` : SITE_NAME
    trackPageView({ pathname: normalized, title: document.title })
  }, [pathname])
}
