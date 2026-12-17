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

const POSITIVE = '#34d399'
const NEGATIVE = '#f87171'
const MUTED = '#8b98a5'
const PANEL = '#121820'
const BORDER = '#1f2933'
const FG = '#e6edf3'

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
      const x = tile.points.length === 1 ? width / 2 : (i / (tile.points.length - 1)) * width
      const y = padY + (1 - (p.value - min) / span) * (height - padY * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  const stroke = tile.stroke ?? '#60a5fa'
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg"><polyline fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${coords}"/></svg>`
}

function barsSvg(tile: OgBarsTile, width: number, height: number): string {
  const items = tile.items.slice(0, 6)
  if (!items.length) return ''
  const max = Math.max(...items.map((i) => Math.abs(i.value)), 1)
  const rowH = height / items.length
  const labelW = 110
  const noteW = 70
  const barMax = width - labelW - noteW - 16
  const parts: string[] = []
  items.forEach((item, i) => {
    const y = i * rowH
    const barW = Math.max(2, (Math.abs(item.value) / max) * barMax)
    const fill = item.highlight ? '#60a5fa' : item.value < 0 ? NEGATIVE : '#3b82f6'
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
      ? 'rgba(52,211,153,0.15)'
      : tile.changeTone === 'down'
        ? 'rgba(248,113,113,0.15)'
        : 'rgba(139,152,165,0.12)'
  const bits = [tile.changeText, tile.changeAbsText].filter(Boolean).join(' · ')
  return `<div style="display:flex;align-items:center;margin-top:6px"><span style="font-family:'IBM Plex Mono';font-size:18px;color:${color};background:${bg};padding:3px 8px;border-radius:4px">${escapeHtml(bits)}</span></div>`
}

function tileShell(inner: string): string {
  return `<div style="display:flex;flex-direction:column;flex:1;min-width:0;background:${PANEL};border:1px solid ${BORDER};border-radius:6px;padding:16px 18px;overflow:hidden">${inner}</div>`
}

function renderKpi(tile: OgKpiTile): string {
  const unit = tile.unit
    ? `<span style="font-family:'IBM Plex Mono';font-size:20px;color:${MUTED};margin-left:6px">${escapeHtml(tile.unit)}</span>`
    : ''
  return tileShell(`
    <div style="font-family:'IBM Plex Mono';font-size:16px;letter-spacing:2px;text-transform:uppercase;color:${MUTED}">${escapeHtml(tile.label)}</div>
    <div style="display:flex;align-items:baseline;margin-top:10px">
      <span style="font-family:'IBM Plex Sans';font-size:44px;font-weight:600;color:${FG};font-variant-numeric:tabular-nums;line-height:1">${escapeHtml(tile.valueText)}</span>${unit}
    </div>
    ${changeBadge(tile)}
  `)
}

function renderSparkline(tile: OgSparklineTile): string {
  const unit = tile.unit
    ? `<span style="font-family:'IBM Plex Mono';font-size:18px;color:${MUTED};margin-left:6px">${escapeHtml(tile.unit)}</span>`
    : ''
  return tileShell(`
    <div style="font-family:'IBM Plex Mono';font-size:15px;letter-spacing:2px;text-transform:uppercase;color:${MUTED}">${escapeHtml(tile.label)}</div>
    <div style="display:flex;align-items:baseline;margin-top:6px">
      <span style="font-family:'IBM Plex Sans';font-size:36px;font-weight:600;color:${FG};font-variant-numeric:tabular-nums;line-height:1">${escapeHtml(tile.valueText)}</span>${unit}
    </div>
    ${changeBadge(tile)}
    <div style="margin-top:auto;padding-top:10px">${sparkPolyline(tile, 240, 56)}</div>
  `)
}

function renderBars(tile: OgBarsTile): string {
  return tileShell(`
    <div style="font-family:'IBM Plex Mono';font-size:15px;letter-spacing:2px;text-transform:uppercase;color:${MUTED};margin-bottom:8px">${escapeHtml(tile.label)}${tile.unit ? ` · ${escapeHtml(tile.unit)}` : ''}</div>
    <div style="flex:1;display:flex;align-items:center">${barsSvg(tile, 480, Math.min(200, tile.items.length * 36))}</div>
  `)
}

function renderDumbbell(tile: OgDumbbellTile): string {
  return tileShell(`
    <div style="font-family:'IBM Plex Mono';font-size:15px;letter-spacing:2px;text-transform:uppercase;color:${MUTED};margin-bottom:4px">${escapeHtml(tile.label)}</div>
    <div style="font-family:'IBM Plex Mono';font-size:13px;color:${MUTED};margin-bottom:8px">${escapeHtml(tile.leftName)} · ${escapeHtml(tile.rightName)}</div>
    <div style="flex:1;display:flex;align-items:center">${dumbbellSvg(tile, 480, Math.min(200, tile.items.length * 36))}</div>
  `)
}

function renderTile(tile: OgTile): string {
  switch (tile.kind) {
    case 'kpi':
      return renderKpi(tile)
    case 'sparkline':
      return renderSparkline(tile)
    case 'bars':
      return renderBars(tile)
    case 'dumbbell':
      return renderDumbbell(tile)
  }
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
    <div style="font-size:${headingSize}px;font-weight:600;line-height:1.05;color:#f8fafc">${escapeHtml(heading)}</div>
    <div style="font-size:24px;line-height:1.35;color:#9aa7b4;max-width:1000px">${escapeHtml(meta.description)}</div>
  </div>`
}

function tilesBody(meta: OgPageMeta, accent: string, tiles: OgTile[]): string {
  const heading = meta.title || 'Overview'
  const kicker = meta.title ? meta.section : 'Resumen'
  const count = tiles.length
  const cols = count <= 2 ? count : count === 3 ? 3 : 2
  return `
  <div style="display:flex;flex-direction:column;gap:14px;flex:1;min-height:0">
    <div style="display:flex;flex-direction:column;gap:4px">
      <div style="font-family:'IBM Plex Mono';font-size:18px;letter-spacing:2px;text-transform:uppercase;color:${accent}">${escapeHtml(kicker)}</div>
      <div style="font-size:34px;font-weight:600;line-height:1.1;color:#f8fafc">${escapeHtml(heading)}</div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:12px;flex:1;min-height:0">
      ${tiles
        .map(
          (t) =>
            `<div style="display:flex;flex:1 1 ${cols === 3 ? '30%' : '45%'};min-width:${cols === 3 ? '280px' : '340px'};max-width:100%">${renderTile(t)}</div>`,
        )
        .join('')}
    </div>
  </div>`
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
<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:40px 48px;background:#0b0f14;color:${FG};font-family:'IBM Plex Sans';border-left:10px solid ${options.accent}">
  <div style="display:flex;align-items:center;gap:12px;font-family:'IBM Plex Mono';font-size:20px;letter-spacing:3px;text-transform:uppercase;color:${MUTED}">
    <div style="width:12px;height:12px;border-radius:9999px;background:${options.accent}"></div>
    <span style="color:${FG};font-weight:600">ArgentinaDatos</span>
    <span style="color:${options.accent};font-weight:600">Terminal</span>
  </div>
  ${body}
  <div style="display:flex;justify-content:space-between;align-items:center;font-family:'IBM Plex Mono';font-size:18px;color:${MUTED};border-top:1px solid ${BORDER};padding-top:16px;margin-top:12px">
    <span>${escapeHtml(host)}</span>
    <span>Datos al ${escapeHtml(options.buildDateLabel)}</span>
  </div>
</div>`
}
