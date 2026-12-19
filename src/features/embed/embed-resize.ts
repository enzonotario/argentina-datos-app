/** Parent ↔ embed iframe resize protocol. */
export const EMBED_RESIZE_MESSAGE = 'argentinadatos:embed-resize'

export const EMBED_HOSTED_CLASS = 'embed-hosted'

const DEFAULT_EMBED_HEIGHT = 420
/** Embed shell padding (`p-2`) plus footer under the panel. */
const EMBED_CHROME_PX = 40

export function isFramed(): boolean {
  return window.parent !== window
}

function px(value: string): number {
  const n = Number.parseFloat(value)
  return Number.isFinite(n) ? n : 0
}

/**
 * Full document content height for a hosted embed.
 * Measures content-sized boxes only (never the iframe viewport) so the parent
 * resizing the frame cannot feed back into a taller report.
 */
export function measureEmbedHeight(root: HTMLElement): number {
  const doc = root.ownerDocument
  const html = doc.documentElement
  const body = doc.body
  const bodyStyle = getComputedStyle(body)
  const htmlStyle = getComputedStyle(html)
  const rootStyle = getComputedStyle(root)

  // Bottom of the painted content, including trailing margins/padding that
  // scrollHeight on an inner root can miss.
  const rootBottom =
    root.getBoundingClientRect().bottom +
    px(rootStyle.marginBottom) +
    px(bodyStyle.paddingBottom) +
    px(bodyStyle.marginBottom) +
    px(htmlStyle.paddingBottom) +
    px(htmlStyle.marginBottom)

  // html/body are `height: auto` while hosted, so these track content. Prefer
  // offsetHeight over documentElement.scrollHeight: the latter can equal the
  // iframe viewport when the frame is taller than the content.
  return Math.ceil(
    Math.max(
      html.offsetHeight,
      body.scrollHeight,
      body.offsetHeight,
      root.scrollHeight,
      root.offsetHeight,
      root.getBoundingClientRect().height,
      rootBottom,
    ),
  )
}

/**
 * Initial iframe height for the copy-paste snippet: live panel size plus embed
 * chrome, or the previous fixed default when the panel is not in the document.
 */
export function measurePanelEmbedHeight(
  panelKey: string,
  fallback = DEFAULT_EMBED_HEIGHT,
): number {
  if (typeof document === 'undefined') return fallback
  const el = document.querySelector(`[data-panel-key="${CSS.escape(panelKey)}"]`)
  if (!(el instanceof HTMLElement)) return fallback
  const height = Math.ceil(el.getBoundingClientRect().height) + EMBED_CHROME_PX
  return height > 0 ? height : fallback
}
