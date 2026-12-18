import { Suspense, useEffect, useState, type ComponentType } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { EmbedModeProvider, useEmbedMode } from '@/features/embed/EmbedModeContext'
import { PanelKeyProvider } from '@/features/embed/PanelKeyContext'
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
    <div className="bg-background text-muted-foreground flex min-h-svh items-center justify-center p-4 font-mono text-sm">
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
      <EmbedShellInner
        Page={Page}
        gaveUp={gaveUp}
        setPortalRoot={setPortalRoot}
      />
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

  const path = search.path
  const panel = search.panel

  if (!path || !panel) {
    return <EmbedNotFound />
  }

  return <EmbedShell key={`${path}::${panel}`} path={path} panel={panel} />
}
