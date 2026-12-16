import { domToCanvas } from 'modern-screenshot'

export const CAPTURE_EXCLUDE_ATTR = 'data-capture-exclude'

/** Set on the panel root while capturing so glossary underlines can be hidden. */
export const CAPTURE_CAPTURING_ATTR = 'data-capturing'

export interface PanelCaptureOptions {
  /** Source names shown on the branded footer (right side). */
  sourceNames?: string[]
  /** Brand label on the left. */
  brand?: string
  /** Pixel ratio for the export. */
  scale?: number
}

function cssColor(el: HTMLElement, prop: string, fallback: string): string {
  const value = getComputedStyle(el).getPropertyValue(prop).trim()
  return value || fallback
}

function readThemeColors(el: HTMLElement) {
  return {
    background: cssColor(el, '--panel', cssColor(el, '--card', '#fafafa')),
    foreground: cssColor(el, '--muted-foreground', '#737373'),
    border: cssColor(el, '--border', '#e5e5e5'),
  }
}

function excludeFromCapture(node: Node): boolean {
  if (!(node instanceof Element)) return true
  if (node.hasAttribute(CAPTURE_EXCLUDE_ATTR)) return false
  if (node.closest(`[${CAPTURE_EXCLUDE_ATTR}]`)) return false
  return true
}

/**
 * Temporarily hides scrollbars inside the panel (e.g. capped tables) so the
 * capture shows the visible area cleanly, without scrollbars that also steal
 * width and clip the last column. Returns a restore function.
 */
function hideScrollbars(root: HTMLElement): () => void {
  const touched: Array<{ el: HTMLElement; overflow: string; scrollbarWidth: string }> = []
  const nodes = [root, ...Array.from(root.querySelectorAll<HTMLElement>('*'))]
  for (const el of nodes) {
    const cs = getComputedStyle(el)
    const scrolls = /(auto|scroll)/.test(`${cs.overflowX} ${cs.overflowY}`)
    if (!scrolls) continue
    touched.push({
      el,
      overflow: el.style.overflow,
      scrollbarWidth: el.style.getPropertyValue('scrollbar-width'),
    })
    el.style.overflow = 'hidden'
    el.style.setProperty('scrollbar-width', 'none')
  }
  return () => {
    for (const t of touched) {
      t.el.style.overflow = t.overflow
      t.el.style.setProperty('scrollbar-width', t.scrollbarWidth)
    }
  }
}

/**
 * Renders a panel DOM node to a PNG blob at 2x, excluding interactive chrome
 * marked with `data-capture-exclude`, and appending a branded footer strip.
 */
export async function capturePanelPng(
  el: HTMLElement,
  options: PanelCaptureOptions = {},
): Promise<Blob> {
  const scale = options.scale ?? 2
  const brand = options.brand ?? 'argentinadatos.com'
  const sources = (options.sourceNames ?? []).filter(Boolean)
  const colors = readThemeColors(el)

  const restore = hideScrollbars(el)
  el.setAttribute(CAPTURE_CAPTURING_ATTR, '')
  let panelCanvas: HTMLCanvasElement
  try {
    panelCanvas = await domToCanvas(el, {
      scale,
      backgroundColor: colors.background,
      filter: excludeFromCapture,
    })
  } finally {
    el.removeAttribute(CAPTURE_CAPTURING_ATTR)
    restore()
  }

  const footerH = Math.round(28 * scale)
  const padX = Math.round(10 * scale)
  const out = document.createElement('canvas')
  out.width = panelCanvas.width
  out.height = panelCanvas.height + footerH
  const ctx = out.getContext('2d')
  if (!ctx) throw new Error('No se pudo crear el canvas de captura')

  ctx.fillStyle = colors.background
  ctx.fillRect(0, 0, out.width, out.height)
  ctx.drawImage(panelCanvas, 0, 0)

  ctx.fillStyle = colors.background
  ctx.fillRect(0, panelCanvas.height, out.width, footerH)
  ctx.strokeStyle = colors.border
  ctx.lineWidth = Math.max(1, scale * 0.5)
  ctx.beginPath()
  ctx.moveTo(0, panelCanvas.height + 0.5)
  ctx.lineTo(out.width, panelCanvas.height + 0.5)
  ctx.stroke()

  ctx.fillStyle = colors.foreground
  ctx.font = `${Math.round(10 * scale)}px "IBM Plex Mono", ui-monospace, monospace`
  ctx.textBaseline = 'middle'
  const midY = panelCanvas.height + footerH / 2
  ctx.textAlign = 'left'
  ctx.fillText(brand, padX, midY)
  if (sources.length > 0) {
    ctx.textAlign = 'right'
    ctx.fillText(sources.join(' · '), out.width - padX, midY)
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    out.toBlob((b) => resolve(b), 'image/png'),
  )
  if (!blob) throw new Error('No se pudo generar el PNG')
  return blob
}

export function slugifyFilename(title: string, date = new Date()): string {
  const slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  const day = date.toISOString().slice(0, 10)
  return `${slug || 'panel'}-${day}.png`
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function canWriteClipboardImage(): boolean {
  return (
    typeof ClipboardItem !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function'
  )
}

/** Copy PNG to clipboard. Throws if unsupported or denied. */
export async function copyPngToClipboard(blob: Blob): Promise<void> {
  if (!canWriteClipboardImage()) {
    throw new Error('CLIPBOARD_UNSUPPORTED')
  }
  // Safari prefers a delayed Promise for ClipboardItem.
  const item = new ClipboardItem({
    'image/png': Promise.resolve(blob),
  })
  await navigator.clipboard.write([item])
}
