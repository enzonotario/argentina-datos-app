/**
 * Google Analytics (gtag) helpers.
 *
 * `index.html` configures gtag with `send_page_view: false`, so page views are sent
 * from here once the route title is set (GA's history-based page views fire before
 * React updates `document.title` and would report the previous page's title).
 */

type GtagFn = (command: 'event', name: string, params?: Record<string, unknown>) => void

declare global {
  interface Window {
    gtag?: GtagFn
  }
}

function gtag(name: string, params: Record<string, unknown>) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return
  window.gtag('event', name, params)
}

/** First path segment, e.g. "/economia/ahorro" → "economia", "/" → "overview". */
export function sectionFromPath(pathname: string): string {
  const first = pathname.split('/').filter(Boolean)[0]
  return first ?? 'overview'
}

let lastTracked: string | null = null

export function trackPageView(options: {
  pathname: string
  title: string
  extra?: Record<string, unknown>
}) {
  const location = `${window.location.origin}${options.pathname}${window.location.search}`
  // Skip duplicate effects for the same location (e.g. StrictMode double-run).
  if (lastTracked === location) return
  lastTracked = location
  gtag('page_view', {
    page_title: options.title,
    page_location: location,
    page_path: options.pathname,
    page_section: sectionFromPath(options.pathname),
    ...options.extra,
  })
}
