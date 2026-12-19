/** Pre-rendered circular markers for chart line-end portraits. */

const RENDER_PX = 44
const RING_WIDTH = 3

export const PORTRAIT_MARKER_SIZE = 22

export interface PortraitMarkerStyle {
  ring: string
  fill: string
  text: string
}

function canDraw(): boolean {
  return typeof document !== 'undefined'
}

function canvasContext(size: number): CanvasRenderingContext2D | null {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  return canvas.getContext('2d')
}

function strokeRing(ctx: CanvasRenderingContext2D, size: number, color: string): void {
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, size / 2 - RING_WIDTH / 2, 0, Math.PI * 2)
  ctx.strokeStyle = color
  ctx.lineWidth = RING_WIDTH
  ctx.stroke()
}

/** Circular initials badge used while a photo loads or when it fails. */
export function initialsMarkerDataUrl(
  initials: string,
  style: PortraitMarkerStyle,
): string | null {
  if (!canDraw()) return null
  const ctx = canvasContext(RENDER_PX)
  if (!ctx) return null

  ctx.beginPath()
  ctx.arc(RENDER_PX / 2, RENDER_PX / 2, RENDER_PX / 2 - RING_WIDTH, 0, Math.PI * 2)
  ctx.fillStyle = style.fill
  ctx.fill()

  ctx.fillStyle = style.text
  ctx.font = '600 16px "IBM Plex Mono", ui-monospace, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(initials.slice(0, 2), RENDER_PX / 2, RENDER_PX / 2 + 0.5)

  strokeRing(ctx, RENDER_PX, style.ring)
  return ctx.canvas.toDataURL('image/png')
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('portrait load failed'))
    img.src = url
  })
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number,
): void {
  const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight)
  const w = img.naturalWidth * scale
  const h = img.naturalHeight * scale
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
}

/**
 * Load a portrait URL and return a circular PNG data URL with a colored ring.
 * Returns null when the image cannot be loaded or drawn.
 */
export async function loadPortraitMarkerDataUrl(
  url: string,
  ring: string,
): Promise<string | null> {
  if (!canDraw() || !url) return null
  try {
    const img = await loadImage(url)
    if (!img.naturalWidth || !img.naturalHeight) return null
    const ctx = canvasContext(RENDER_PX)
    if (!ctx) return null

    ctx.save()
    ctx.beginPath()
    ctx.arc(
      RENDER_PX / 2,
      RENDER_PX / 2,
      RENDER_PX / 2 - RING_WIDTH,
      0,
      Math.PI * 2,
    )
    ctx.clip()
    drawCover(ctx, img, RENDER_PX)
    ctx.restore()

    strokeRing(ctx, RENDER_PX, ring)
    return ctx.canvas.toDataURL('image/png')
  } catch {
    return null
  }
}
