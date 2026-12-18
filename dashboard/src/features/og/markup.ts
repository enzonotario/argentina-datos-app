import type {
  OgBarsTile,
  OgDumbbellTile,
  OgKpiTile,
  OgPageMeta,
  OgRenderOptions,
  OgSparklineTile,
  OgTile,
} from '@/features/og/types'

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

const POSITIVE = '#059669'
const NEGATIVE = '#dc2626'
const MUTED = '#6b7280'
const PANEL = '#ffffff'
const BORDER = '#e7e5e4'
const FG = '#111827'

/** Fixed canvas geometry (1200×630) so tiles never overflow into the footer. */
const CONTENT_W = 1200 - 48 * 2
const GRID_H = 372
const GAP = 12
const TILE_PAD_X = 18
const TILE_PAD_Y = 16

interface TileBox {
  width: number
  height: number
}

function changeColor(tone: 'up' | 'down' | 'flat' | undefined): string {
  if (tone === 'up') return POSITIVE
  if (tone === 'down') return NEGATIVE
  return MUTED
}

function sparkPolyline(tile: OgSparklineTile, width: number, height: number): string {
  const values = tile.points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const padY = 4
  const coords = tile.points
    .map((p, i) => {
      const x =
        tile.points.length === 1 ? width / 2 : (i / (tile.points.length - 1)) * width
      const y = padY + (1 - (p.value - min) / span) * (height - padY * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  const stroke = tile.stroke ?? '#3b82f6'
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg"><polyline fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${coords}"/></svg>`
}

function barsSvg(tile: OgBarsTile, width: number, height: number): string {
  const items = tile.items.slice(0, 6)
  if (!items.length) return ''
  const max = Math.max(...items.map((i) => Math.abs(i.value)), 1)
  const rowH = height / items.length
  // ~8.6px per mono char at 14px; cap so bars keep at least half the width.
  const labelW = Math.min(
    Math.round(width * 0.45),
    Math.max(64, Math.max(...items.map((i) => i.label.length)) * 8.6 + 12),
  )
  const noteW = Math.max(
    56,
    Math.max(...items.map((i) => (i.note ?? '').length)) * 9 + 12,
  )
  const barMax = Math.max(20, width - labelW - noteW - 8)
  const parts: string[] = []
  items.forEach((item, i) => {
    const y = i * rowH
    const barW = Math.max(2, (Math.abs(item.value) / max) * barMax)
    const fill = item.tied
      ? '#f59e0b'
      : item.highlight
        ? '#60a5fa'
        : item.value < 0
          ? NEGATIVE
          : '#3b82f6'
    parts.push(
      `<text x="0" y="${y + rowH * 0.62}" fill="${MUTED}" font-size="14" font-family="IBM Plex Mono">${escapeHtml(item.label)}</text>`,
      `<rect x="${labelW}" y="${y + rowH * 0.22}" width="${barW.toFixed(1)}" height="${(rowH * 0.5).toFixed(1)}" fill="${fill}" rx="2"/>`,
    )
    if (item.note) {
      parts.push(
        `<text x="${width}" y="${y + rowH * 0.62}" fill="${FG}" font-size="14" font-family="IBM Plex Mono" text-anchor="end">${escapeHtml(item.note)}</text>`,
      )
    }
  })
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>`
}

function dumbbellSvg(tile: OgDumbbellTile, width: number, height: number): string {
  const items = tile.items.slice(0, 6)
  if (!items.length) return ''
  const values = items.flatMap((i) => [i.left, i.right])
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const labelW = 100
  const noteW = 64
  const trackX0 = labelW
  const trackX1 = width - noteW
  const trackW = trackX1 - trackX0
  const rowH = height / items.length
  const xOf = (v: number) => trackX0 + ((v - min) / span) * trackW
  const parts: string[] = []
  items.forEach((item, i) => {
    const y = i * rowH + rowH / 2
    const x1 = xOf(item.left)
    const x2 = xOf(item.right)
    parts.push(
      `<text x="0" y="${y + 5}" fill="${MUTED}" font-size="14" font-family="IBM Plex Mono">${escapeHtml(item.label)}</text>`,
      `<line x1="${x1.toFixed(1)}" y1="${y}" x2="${x2.toFixed(1)}" y2="${y}" stroke="${BORDER}" stroke-width="3"/>`,
      `<circle cx="${x1.toFixed(1)}" cy="${y}" r="5" fill="#38bdf8"/>`,
      `<circle cx="${x2.toFixed(1)}" cy="${y}" r="5" fill="#f472b6"/>`,
    )
    if (item.note) {
      parts.push(
        `<text x="${width}" y="${y + 5}" fill="${FG}" font-size="13" font-family="IBM Plex Mono" text-anchor="end">${escapeHtml(item.note)}</text>`,
      )
    }
  })
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>`
}

function changeBadge(tile: OgKpiTile | OgSparklineTile): string {
  if (!tile.changeText && !tile.changeAbsText) return ''
  const color = changeColor(tile.changeTone)
  const bg =
    tile.changeTone === 'up'
      ? 'rgba(5,150,105,0.12)'
      : tile.changeTone === 'down'
        ? 'rgba(220,38,38,0.1)'
        : 'rgba(107,114,128,0.1)'
  const bits = [tile.changeText, tile.changeAbsText].filter(Boolean).join(' · ')
  return `<div style="display:flex;align-items:center;margin-top:6px"><span style="font-family:'IBM Plex Mono';font-size:18px;color:${color};background:${bg};padding:3px 8px;border-radius:4px">${escapeHtml(bits)}</span></div>`
}

/** `#rrggbb` → `rgba(r,g,b,a)`. */
function withAlpha(hex: string, alpha: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!m) return hex
  const n = Number.parseInt(m[1]!, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}

/** Secondary hues blended opposite the tile tint (mesh-style glow). */
const COMPANIONS = ['#8b5cf6', '#06b6d4', '#ec4899', '#f59e0b', '#3b82f6', '#10b981']

/** Glow anchors per tile slot: [tint corner, companion corner]. */
const ANCHORS: Array<[string, string]> = [
  ['0% 0%', '100% 100%'],
  ['100% 0%', '0% 100%'],
  ['0% 100%', '100% 0%'],
  ['100% 100%', '0% 0%'],
]

/** Two soft glows (tile tint + a companion hue) over the panel color. */
function tileBackground(tint: string, index: number): string {
  const [a, b] = ANCHORS[index % ANCHORS.length]!
  const companion =
    COMPANIONS.find((c, i) => i >= index % COMPANIONS.length && c !== tint) ??
    COMPANIONS[0]!
  return [
    `radial-gradient(circle at ${a}, ${withAlpha(tint, 0.2)} 0%, ${withAlpha(tint, 0.07)} 30%, rgba(255,255,255,0) 60%)`,
    `radial-gradient(circle at ${b}, ${withAlpha(companion, 0.1)} 0%, rgba(255,255,255,0) 50%)`,
    `linear-gradient(160deg, ${PANEL} 0%, #fcfcfb 100%)`,
  ].join(', ')
}

function tileTint(tile: OgTile, accent: string): string {
  if (tile.kind === 'sparkline' && tile.stroke) return tile.stroke
  if (tile.kind === 'kpi' || tile.kind === 'sparkline') {
    if (tile.changeTone === 'up') return POSITIVE
    if (tile.changeTone === 'down') return NEGATIVE
  }
  return accent
}

function tileShell(inner: string, box: TileBox, tint: string, index = 0): string {
  return `<div style="display:flex;flex-direction:column;width:${box.width}px;height:${box.height}px;background:${tileBackground(tint, index)};border:1px solid ${BORDER};border-radius:16px;box-shadow:0 1px 2px rgba(15,23,42,0.04), 0 4px 16px rgba(15,23,42,0.04);padding:${TILE_PAD_Y}px ${TILE_PAD_X}px;overflow:hidden">${inner}</div>`
}

function innerW(box: TileBox): number {
  return box.width - TILE_PAD_X * 2 - 2
}

function innerH(box: TileBox): number {
  return box.height - TILE_PAD_Y * 2 - 2
}

function renderKpi(tile: OgKpiTile, box: TileBox, tint: string, index: number): string {
  const unit = tile.unit
    ? `<span style="font-family:'IBM Plex Mono';font-size:20px;color:${MUTED};margin-left:6px">${escapeHtml(tile.unit)}</span>`
    : ''
  return tileShell(
    `
    <div style="font-family:'IBM Plex Mono';font-size:16px;letter-spacing:2px;text-transform:uppercase;color:${MUTED}">${escapeHtml(tile.label)}</div>
    <div style="display:flex;align-items:baseline;margin-top:10px">
      <span style="font-family:'IBM Plex Sans';font-size:44px;font-weight:600;color:${FG};font-variant-numeric:tabular-nums;line-height:1">${escapeHtml(tile.valueText)}</span>${unit}
    </div>
    ${changeBadge(tile)}
    ${
      tile.caption
        ? `<div style="margin-top:auto;font-family:'IBM Plex Mono';font-size:17px;line-height:1.35;color:${FG};line-clamp:2">${escapeHtml(tile.caption)}</div>`
        : ''
    }
  `,
    box,
    tint,
    index,
  )
}

function renderSparkline(
  tile: OgSparklineTile,
  box: TileBox,
  tint: string,
  index: number,
): string {
  // label (~20) + value (~40) + badge (~36) + gaps
  const sparkH = Math.max(36, Math.min(160, innerH(box) - 116))
  const unit = tile.unit
    ? `<span style="font-family:'IBM Plex Mono';font-size:18px;color:${MUTED};margin-left:6px">${escapeHtml(tile.unit)}</span>`
    : ''
  return tileShell(
    `
    <div style="font-family:'IBM Plex Mono';font-size:15px;letter-spacing:2px;text-transform:uppercase;color:${MUTED}">${escapeHtml(tile.label)}</div>
    <div style="display:flex;align-items:baseline;margin-top:6px">
      <span style="font-family:'IBM Plex Sans';font-size:36px;font-weight:600;color:${FG};font-variant-numeric:tabular-nums;line-height:1">${escapeHtml(tile.valueText)}</span>${unit}
    </div>
    ${changeBadge(tile)}
    <div style="display:flex;margin-top:auto;padding-top:8px">${sparkPolyline(tile, innerW(box), sparkH)}</div>
  `,
    box,
    tint,
    index,
  )
}

function chartH(box: TileBox, header: number, rows: number): number {
  return Math.max(40, Math.min(innerH(box) - header, rows * 40))
}

function renderBars(tile: OgBarsTile, box: TileBox, tint: string, index: number): string {
  return tileShell(
    `
    <div style="font-family:'IBM Plex Mono';font-size:15px;letter-spacing:2px;text-transform:uppercase;color:${MUTED};margin-bottom:8px">${escapeHtml(tile.label)}${tile.unit ? ` · ${escapeHtml(tile.unit)}` : ''}</div>
    <div style="flex:1;display:flex;align-items:center">${barsSvg(tile, innerW(box), chartH(box, 30, Math.min(6, tile.items.length)))}</div>
  `,
    box,
    tint,
    index,
  )
}

function renderDumbbell(
  tile: OgDumbbellTile,
  box: TileBox,
  tint: string,
  index: number,
): string {
  return tileShell(
    `
    <div style="font-family:'IBM Plex Mono';font-size:15px;letter-spacing:2px;text-transform:uppercase;color:${MUTED};margin-bottom:4px">${escapeHtml(tile.label)}</div>
    <div style="font-family:'IBM Plex Mono';font-size:13px;color:${MUTED};margin-bottom:8px">${escapeHtml(tile.leftName)} · ${escapeHtml(tile.rightName)}</div>
    <div style="flex:1;display:flex;align-items:center">${dumbbellSvg(tile, innerW(box), chartH(box, 56, Math.min(6, tile.items.length)))}</div>
  `,
    box,
    tint,
    index,
  )
}

function renderTile(tile: OgTile, box: TileBox, accent: string, index: number): string {
  const tint = tileTint(tile, accent)
  switch (tile.kind) {
    case 'kpi':
      return renderKpi(tile, box, tint, index)
    case 'sparkline':
      return renderSparkline(tile, box, tint, index)
    case 'bars':
      return renderBars(tile, box, tint, index)
    case 'dumbbell':
      return renderDumbbell(tile, box, tint, index)
  }
}

/** 1 → full, 2 → side by side, 3 → one row of three, 4 → 2×2. */
function gridBoxes(count: number): TileBox[] {
  const cols = count <= 3 ? count : 2
  const rows = Math.ceil(count / cols)
  const width = Math.floor((CONTENT_W - GAP * (cols - 1)) / cols)
  const height = Math.floor((GRID_H - GAP * (rows - 1)) / rows)
  return Array.from({ length: count }, () => ({ width, height }))
}

function textOnlyBody(meta: OgPageMeta, accent: string): string {
  const heading = meta.title || 'Datos públicos de Argentina'
  const kicker = meta.title
    ? meta.section
    : 'Economía · Mercados · Gobierno · Sociedad · Territorio'
  const headingSize = heading.length > 42 ? 48 : heading.length > 24 ? 56 : 64
  return `
  <div style="display:flex;flex-direction:column;gap:14px;flex:1;justify-content:center">
    <div style="font-family:'IBM Plex Mono';font-size:22px;letter-spacing:3px;text-transform:uppercase;color:${accent}">${escapeHtml(kicker)}</div>
    <div style="font-size:${headingSize}px;font-weight:600;line-height:1.05;color:#0f172a">${escapeHtml(heading)}</div>
    <div style="font-size:24px;line-height:1.35;color:#4b5563;max-width:1000px">${escapeHtml(meta.description)}</div>
  </div>`
}

function tilesBody(meta: OgPageMeta, accent: string, tiles: OgTile[]): string {
  const heading = meta.title || 'Overview'
  const kicker = meta.title ? meta.section : 'Resumen'
  const shown = tiles.slice(0, 4)
  const boxes = gridBoxes(shown.length)
  return `
  <div style="display:flex;flex-direction:column;gap:14px">
    <div style="display:flex;flex-direction:column;gap:4px">
      <div style="font-family:'IBM Plex Mono';font-size:18px;letter-spacing:2px;text-transform:uppercase;color:${accent}">${escapeHtml(kicker)}</div>
      <div style="font-size:34px;font-weight:600;line-height:1.1;color:#0f172a">${escapeHtml(heading)}</div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:${GAP}px;width:${CONTENT_W}px;height:${GRID_H}px">
      ${shown.map((t, i) => renderTile(t, boxes[i]!, accent, i)).join('')}
    </div>
  </div>`
}

/**
 * Domain styled like the brand line: `dashboard` in the accent color,
 * `argentinadatos` in the foreground and the dots/TLD muted. It sits on the
 * right because X/Twitter overlays the page title on the bottom-left corner.
 */
function renderHost(host: string, accent: string): string {
  const colors = [accent, FG]
  return host
    .split('.')
    .map((part, i) => {
      const color = colors[i] ?? MUTED
      const weight = i < colors.length ? 600 : 400
      return `<span style="color:${color};font-weight:${weight}">${escapeHtml(part)}</span>`
    })
    .join(`<span style="color:${MUTED}">.</span>`)
}

/** Full OG HTML string for Takumi (1200×630). */
export function renderOgMarkup(
  meta: OgPageMeta,
  tiles: OgTile[],
  options: OgRenderOptions,
): string {
  const host = options.siteUrl.replace(/^https?:\/\//, '')
  const body =
    tiles.length > 0
      ? tilesBody(meta, options.accent, tiles)
      : textOnlyBody(meta, options.accent)

  return `
<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:40px 48px;background:radial-gradient(circle at 0% 0%, ${withAlpha(options.accent, 0.16)} 0%, rgba(243,243,241,0) 42%), radial-gradient(circle at 100% 0%, rgba(139,92,246,0.1) 0%, rgba(243,243,241,0) 38%), radial-gradient(circle at 85% 110%, rgba(6,182,212,0.1) 0%, rgba(243,243,241,0) 45%), #f3f3f1;color:${FG};font-family:'IBM Plex Sans'">
  <div style="display:flex;justify-content:space-between;align-items:center;font-family:'IBM Plex Mono';text-transform:uppercase;color:${MUTED}">
    <div style="display:flex;align-items:center;gap:12px;font-size:20px;letter-spacing:3px">
      <div style="width:12px;height:12px;border-radius:9999px;background:${options.accent}"></div>
      <span style="color:${FG};font-weight:600">ArgentinaDatos</span>
      <span style="color:${options.accent};font-weight:600">Dashboard</span>
    </div>
    <span style="font-size:16px;letter-spacing:1px">Datos al ${escapeHtml(options.buildDateLabel)}</span>
  </div>
  ${body}
  <div style="display:flex;justify-content:flex-end;align-items:center;font-family:'IBM Plex Mono';font-size:18px;letter-spacing:3px;text-transform:uppercase;color:${MUTED};border-top:1px solid ${BORDER};padding-top:16px;margin-top:12px">
    ${renderHost(host, options.accent)}
  </div>
</div>`
}
