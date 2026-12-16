import { useEffect } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'

const HIGHLIGHT_MS = 1500
const GIVE_UP_MS = 6000

function panelSelector(key: string): string {
  return `[data-panel-key="${CSS.escape(key)}"]`
}

/**
 * When the URL has `?panel=<key>`, scroll the matching block into view, flash
 * a ring, then drop the param. Embed routes keep their own `panel` param and
 * must not mount this hook.
 */
export function usePanelFocus() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const searchStr = useRouterState({ select: (state) => state.location.searchStr })
  const navigate = useNavigate()

  useEffect(() => {
    if (pathname === '/embed' || pathname.startsWith('/embed/')) return

    const key = new URLSearchParams(searchStr).get('panel')
    if (!key) return

    let cancelled = false
    let current: HTMLElement | null = null
    let highlightTimer = 0
    let giveUpTimer = 0

    const clearParam = () => {
      if (cancelled) return
      const params = new URLSearchParams(window.location.search)
      if (params.get('panel') !== key) return
      params.delete('panel')
      const next = params.toString()
      void navigate({
        href: `${window.location.pathname}${next ? `?${next}` : ''}${window.location.hash}`,
        replace: true,
        resetScroll: false,
      })
    }

    const highlight = (element: HTMLElement) => {
      if (current === element) return
      current?.removeAttribute('data-panel-focus')
      current = element
      element.setAttribute('data-panel-focus', 'true')
      element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' })
      window.clearTimeout(highlightTimer)
      highlightTimer = window.setTimeout(() => {
        element.removeAttribute('data-panel-focus')
        observer.disconnect()
        window.clearTimeout(giveUpTimer)
        clearParam()
      }, HIGHLIGHT_MS)
    }

    const scan = () => {
      const element = document.querySelector(panelSelector(key))
      if (element instanceof HTMLElement) highlight(element)
    }

    const observer = new MutationObserver(scan)
    observer.observe(document.body, { childList: true, subtree: true })
    scan()

    giveUpTimer = window.setTimeout(() => {
      if (current) return
      observer.disconnect()
      clearParam()
    }, GIVE_UP_MS)

    return () => {
      cancelled = true
      observer.disconnect()
      window.clearTimeout(highlightTimer)
      window.clearTimeout(giveUpTimer)
    }
  }, [navigate, pathname, searchStr])
}
