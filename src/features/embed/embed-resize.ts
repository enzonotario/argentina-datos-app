/** Parent ↔ embed iframe resize protocol. */
export const EMBED_RESIZE_MESSAGE = 'argentinadatos:embed-resize'

export const EMBED_HOSTED_CLASS = 'embed-hosted'

const DEFAULT_EMBED_HEIGHT = 420
/** Embed shell padding (`p-2`) plus footer under the panel. */
const EMBED_CHROME_PX = 40

export function isFramed(): boolean {
  return window.parent !== window
}

/** Integer content height of the embed root (content-driven, not the iframe viewport). */
export function measureEmbedHeight(root: HTMLElement): number {
  return Math.ceil(Math.max(root.scrollHeight, root.getBoundingClientRect().height))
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
