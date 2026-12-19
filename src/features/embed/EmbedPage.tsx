import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type RefObject,
} from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { EmbedModeProvider, useEmbedMode } from '@/features/embed/EmbedModeContext'
import { PanelKeyProvider } from '@/features/embed/PanelKeyContext'
import {
  EMBED_HOSTED_CLASS,
  EMBED_RESIZE_MESSAGE,
  isFramed,
  measureEmbedHeight,
} from '@/features/embed/embed-resize'
import { resolveEmbedPage } from '@/features/embed/page-loaders'
import { trackPageView } from '@/lib/analytics'
import { applyTheme, getSystemTheme, type Theme } from '@/lib/theme'

/** Host of the page embedding the widget (iframe referrer), when available. */
function referrerHost(): string {
  try {
    return document.referrer ? new URL(document.referrer).host : '(direct)'
  } catch {
    return '(unknown)'
  }
}

const routeApi = getRouteApi('/embed')

/** Wait for data-dependent panels (e.g. KpiSlot → MetricCard) before giving up. */
const NOT_FOUND_MS = 12_000

function resolveEmbedTheme(param: string | undefined): Theme {
  if (param === 'light' || param === 'dark') return param
  return getSystemTheme()
}

function EmbedFooter() {
  return (
    <footer className="text-muted-foreground mt-1.5 flex shrink-0 justify-end px-1 font-mono text-[10px]">
      <a
        href="https://argentinadatos.com"
        target="_blank"
        rel="noopener noreferrer"
        className="hover:text-foreground underline-offset-2 hover:underline"
      >
        argentinadatos.com ↗
      </a>
    </footer>
  )
}

function EmbedNotFound() {
  return (
    <div className="bg-background text-muted-foreground flex min-h-32 items-center justify-center p-4 font-mono text-sm">
      Widget no encontrado
    </div>
  )
}

function EmbedResizeOnFound() {
  const embed = useEmbedMode()
  useEffect(() => {
    if (!embed?.found || !embed.portalRoot) return
    const el = embed.portalRoot
    const fire = () => window.dispatchEvent(new Event('resize'))
    fire()
    const ro = new ResizeObserver(() => fire())
    ro.observe(el)
    const t = window.setTimeout(fire, 100)
    return () => {
      ro.disconnect()
      window.clearTimeout(t)
    }
  }, [embed?.found, embed?.portalRoot])
  return null
}

/** Report content height to the parent frame. No-op when not embedded. */
function useEmbedParentResize(
  rootRef: RefObject<HTMLElement | null>,
  path: string,
  panel: string,
) {
  useLayoutEffect(() => {
    if (!isFramed()) return
    const html = document.documentElement
    html.classList.add(EMBED_HOSTED_CLASS)
    return () => {
      html.classList.remove(EMBED_HOSTED_CLASS)
    }
  }, [])

  useEffect(() => {
    if (!isFramed()) return
    const root = rootRef.current
    if (!root) return

    let lastHeight = 0
    let raf = 0
    let fallback = 0
    let scheduled = false

    const publish = () => {
      const height = measureEmbedHeight(root)
      if (Math.abs(height - lastHeight) < 1) return
      lastHeight = height
      window.parent.postMessage({ type: EMBED_RESIZE_MESSAGE, height, path, panel }, '*')
    }

    const flush = () => {
      if (!scheduled) return
      scheduled = false
      if (raf) {
        window.cancelAnimationFrame(raf)
        raf = 0
      }
      if (fallback) {
        window.clearTimeout(fallback)
        fallback = 0
      }
      publish()
    }

    const schedule = () => {
      if (scheduled) return
      scheduled = true
      raf = window.requestAnimationFrame(flush)
      // Hidden/background frames may pause rAF; still report height.
      fallback = window.setTimeout(flush, 50)
    }

    const ro = new ResizeObserver(schedule)
    ro.observe(root)
    ro.observe(document.body)
    const mo = new MutationObserver(schedule)
    mo.observe(root, { childList: true, subtree: true, characterData: true })
    window.addEventListener('load', schedule)
    // Image load/error do not bubble; capture so portrait/layout shifts remeasure.
    root.addEventListener('load', schedule, true)
    root.addEventListener('error', schedule, true)
    void document.fonts.ready.then(schedule)
    // Cross-origin frames may not deliver ResizeObserver callbacks; keep measuring.
    const poll = window.setInterval(schedule, 500)
    schedule()

    return () => {
      ro.disconnect()
      mo.disconnect()
      window.clearInterval(poll)
      window.removeEventListener('load', schedule)
      root.removeEventListener('load', schedule, true)
      root.removeEventListener('error', schedule, true)
      if (raf) window.cancelAnimationFrame(raf)
      if (fallback) window.clearTimeout(fallback)
    }
  }, [rootRef, path, panel])
}

function EmbedShell({ path, panel }: { path: string; panel: string }) {
  const Page = resolveEmbedPage(path)
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null)
  const [gaveUp, setGaveUp] = useState(false)

  // Remount via key={`${path}::${panel}`} resets gaveUp; only schedule timeout here.
  useEffect(() => {
    const t = window.setTimeout(() => setGaveUp(true), NOT_FOUND_MS)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    trackPageView({
      pathname: '/embed',
      title: `Widget ${panel} · ArgentinaDatos Dashboard`,
      extra: {
        page_section: 'embed',
        embed_path: path,
        embed_panel: panel,
        embed_host: referrerHost(),
      },
    })
  }, [path, panel])

  if (!Page) {
    return <EmbedNotFound />
  }

  return (
    <EmbedModeProvider targetPanel={panel} portalRoot={portalRoot}>
      <EmbedShellInner Page={Page} gaveUp={gaveUp} setPortalRoot={setPortalRoot} />
    </EmbedModeProvider>
  )
}

function EmbedShellInner({
  Page,
  gaveUp,
  setPortalRoot,
}: {
  Page: ComponentType
  gaveUp: boolean
  setPortalRoot: (el: HTMLElement | null) => void
}) {
  const embed = useEmbedMode()
  const found = embed?.found ?? false

  if (gaveUp && !found) {
    return <EmbedNotFound />
  }

  return (
    <div className="bg-background text-foreground flex flex-col p-2">
      <EmbedResizeOnFound />
      <div className="relative min-h-0 w-full">
        {!found ? (
          <div className="text-muted-foreground absolute inset-0 z-10 flex items-center justify-center font-mono text-xs">
            Cargando…
          </div>
        ) : null}
        <div ref={setPortalRoot} className="min-h-0 w-full" />
      </div>
      <EmbedFooter />

      {/*
        Full page rendered with display:none so hooks/queries keep running while
        layout/paint stay off. Matching panel portals into the visible host above.
        Cost: the whole page (and sibling charts) still mounts — acceptable for now.
      */}
      <div className="hidden" aria-hidden>
        <PanelKeyProvider>
          <Suspense fallback={null}>
            <Page />
          </Suspense>
        </PanelKeyProvider>
      </div>
    </div>
  )
}

export function EmbedPage() {
  const search = routeApi.useSearch()
  const rootRef = useRef<HTMLDivElement>(null)
  const path = search.path
  const panel = search.panel

  useEmbedParentResize(rootRef, path ?? '', panel ?? '')

  useEffect(() => {
    const theme = resolveEmbedTheme(search.theme)
    applyTheme(theme)

    if (search.theme === 'auto' || search.theme == null) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      const onChange = () => applyTheme(getSystemTheme())
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
    return undefined
  }, [search.theme])

  if (!path || !panel) {
    return (
      <div ref={rootRef}>
        <EmbedNotFound />
      </div>
    )
  }

  return (
    <div ref={rootRef}>
      <EmbedShell key={`${path}::${panel}`} path={path} panel={panel} />
    </div>
  )
}
