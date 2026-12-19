import { renderArgentinaMapSvg } from '@/features/og/map'
import type {
  OgBarItem,
  OgCard,
  OgChangeTone,
  OgKpiBlock,
  OgPageMeta,
  OgRenderOptions,
  OgSeriesLine,
  OgSparkPoint,
  OgTile,
} from '@/features/og/types'

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

const POSITIVE = '#047857'
const NEGATIVE = '#b91c1c'
const MUTED = '#4b5563'
const BORDER = '#d6d3d1'
const FG = '#0f172a'
const PANEL = '#ffffff'

const CONTENT_W = 1200 - 40 * 2

function changeColor(tone: OgChangeTone | undefined): string {
  if (tone === 'up') return POSITIVE
  if (tone === 'down') return NEGATIVE
  return MUTED
}

function withAlpha(hex: string, alpha: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!m) return hex
  const n = Number.parseInt(m[1]!, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}

function headingSize(title: string): number {
  if (title.length > 28) return 48
  if (title.length > 18) return 56
  return 64
}

function kpiSize(value: string): number {
  if (value.length > 12) return 56
  if (value.length > 8) return 64
  return 76
}

function changeBits(kpi: Pick<OgKpiBlock, 'changeText' | 'changeAbsText'>): string {
  return [kpi.changeText, kpi.changeAbsText].filter(Boolean).join(' · ')
}

function changeBadge(kpi: Pick<OgKpiBlock, 'changeText' | 'changeAbsText' | 'changeTone'>): string {
  const bits = changeBits(kpi)
  if (!bits) return ''
  const color = changeColor(kpi.changeTone)
  const bg =
    kpi.changeTone === 'up'
      ? 'rgba(4,120,87,0.14)'
      : kpi.changeTone === 'down'
        ? 'rgba(185,28,28,0.12)'
        : 'rgba(75,85,99,0.12)'
  return `<span style="font-family:'IBM Plex Mono';font-size:22px;font-weight:600;color:${color};background:${bg};padding:6px 12px;border-radius:6px">${escapeHtml(bits)}</span>`
}

function sparkPath(
  points: OgSparkPoint[],
  width: number,
  height: number,
  stroke: string,
  fill: boolean,
): string {
  if (points.length < 2) return ''
  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const padY = 10
  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * width
    const y = padY + (1 - (p.value - min) / span) * (height - padY * 2)
    return { x, y, i }
  })
  const line = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
  const minI = values.indexOf(min)
  const maxI = values.indexOf(max)
  const markers = [minI, maxI]
    .filter((idx, pos, arr) => arr.indexOf(idx) === pos)
    .map((idx) => {
      const c = coords[idx]!
      const color = idx === maxI ? stroke : MUTED
      return `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5.5" fill="${color}" stroke="#fff" stroke-width="2"/>`
    })
    .join('')
  const area = fill
    ? `<polygon fill="${withAlpha(stroke.startsWith('#') ? stroke : '#2563eb', 0.18)}" points="0,${height} ${line} ${width},${height}"/>`
    : ''
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">${area}<polyline fill="none" stroke="${stroke}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" points="${line}"/>${markers}</svg>`
}

function barsBlock(
  items: OgBarItem[],
  width: number,
  rowH: number,
  accent: string,
  fontSize = 22,
): string {
  const shown = items.slice(0, 6)
  if (!shown.length) return ''
  const max = Math.max(...shown.map((i) => Math.abs(i.value)), 1)
  const charW = fontSize * 0.62
  const labelW = Math.min(
    Math.round(width * 0.4),
    Math.max(96, Math.max(...shown.map((i) => i.label.length)) * charW + 10),
  )
  const noteW = Math.max(
    72,
    Math.max(...shown.map((i) => (i.note ?? String(i.value)).length)) * (fontSize * 0.62) + 12,
  )
  const barMax = Math.max(36, width - labelW - noteW - 16)
  const parts: string[] = []
  shown.forEach((item, i) => {
    const y = i * rowH
    const barW = Math.max(4, (Math.abs(item.value) / max) * barMax)
    const fill = item.tied
      ? '#d97706'
      : item.highlight
        ? accent
        : item.value < 0
          ? NEGATIVE
          : accent
    parts.push(
      `<text x="0" y="${y + rowH * 0.64}" fill="${FG}" font-size="${fontSize}" font-family="IBM Plex Sans" font-weight="600">${escapeHtml(item.label)}</text>`,
      `<rect x="${labelW}" y="${y + rowH * 0.28}" width="${barW.toFixed(1)}" height="${(rowH * 0.42).toFixed(1)}" fill="${fill}" rx="4"/>`,
    )
    const note = item.note ?? String(item.value)
    parts.push(
      `<text x="${width}" y="${y + rowH * 0.64}" fill="${FG}" font-size="${fontSize}" font-family="IBM Plex Mono" font-weight="600" text-anchor="end">${escapeHtml(note)}</text>`,
    )
  })
  const height = shown.length * rowH
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>`
}

function titleBlock(meta: OgPageMeta, accent: string): string {
  const heading = meta.title || 'Overview'
  const kicker = meta.title ? meta.section : 'Resumen'
  return `
    <div style="display:flex;flex-direction:column;gap:4px;min-width:0;flex:1">
      <div style="font-family:'IBM Plex Mono';font-size:20px;letter-spacing:2px;text-transform:uppercase;color:${accent};font-weight:600">${escapeHtml(kicker)}</div>
      <div style="font-size:${headingSize(heading)}px;font-weight:700;line-height:1.02;color:${FG}">${escapeHtml(heading)}</div>
    </div>`
}

function kpiBlock(kpi: OgKpiBlock | undefined): string {
  if (!kpi) return ''
  const unit = kpi.unit
    ? `<span style="font-family:'IBM Plex Mono';font-size:22px;color:${MUTED};margin-left:8px">${escapeHtml(kpi.unit)}</span>`
    : ''
  return `
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;flex-shrink:0">
      <div style="font-family:'IBM Plex Mono';font-size:16px;letter-spacing:1.5px;text-transform:uppercase;color:${MUTED}">${escapeHtml(kpi.label)}</div>
      <div style="display:flex;align-items:baseline">
        <span style="font-family:'IBM Plex Sans';font-size:${kpiSize(kpi.valueText)}px;font-weight:700;color:${FG};font-variant-numeric:tabular-nums;line-height:0.95">${escapeHtml(kpi.valueText)}</span>${unit}
      </div>
      ${changeBadge(kpi)}
    </div>`
}

function headerRow(meta: OgPageMeta, accent: string, kpi?: OgKpiBlock): string {
  return `<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:24px">${titleBlock(meta, accent)}${kpiBlock(kpi)}</div>`
}

function textOnlyBody(meta: OgPageMeta, accent: string): string {
  const heading = meta.title || 'Datos públicos de Argentina'
  const kicker = meta.title
    ? meta.section
    : 'Economía · Mercados · Gobierno · Sociedad · Territorio'
  const size = heading.length > 42 ? 52 : heading.length > 24 ? 60 : 72
  return `
  <div style="display:flex;flex-direction:column;gap:18px;flex:1;justify-content:center">
    <div style="font-family:'IBM Plex Mono';font-size:24px;letter-spacing:3px;text-transform:uppercase;color:${accent};font-weight:600">${escapeHtml(kicker)}</div>
    <div style="font-size:${size}px;font-weight:700;line-height:1.02;color:${FG}">${escapeHtml(heading)}</div>
    <div style="font-size:28px;line-height:1.35;color:#374151;max-width:1080px">${escapeHtml(meta.description)}</div>
  </div>`
}

function seriesBody(
  meta: OgPageMeta,
  accent: string,
  card: Extract<OgCard, { kind: 'series' }>,
): string {
  const chartH = 268
  return `
  <div style="display:flex;flex-direction:column;gap:14px;flex:1">
    ${headerRow(meta, accent, card.kpi)}
    <div style="display:flex;justify-content:space-between;align-items:center">
      <div style="font-family:'IBM Plex Mono';font-size:18px;color:${MUTED}">${escapeHtml(card.periodLabel)}</div>
      <div style="font-family:'IBM Plex Mono';font-size:18px;color:${FG}">mín ${escapeHtml(card.minText)} · máx ${escapeHtml(card.maxText)}</div>
    </div>
    <div style="display:flex;background:${PANEL};border:1px solid ${BORDER};border-radius:16px;padding:12px 8px 8px">${sparkPath(card.points, CONTENT_W - 20, chartH, card.stroke, true)}</div>
  </div>`
}

function rankingBody(
  meta: OgPageMeta,
  accent: string,
  card: Extract<OgCard, { kind: 'ranking' }>,
): string {
  const rows = Math.min(6, Math.max(1, card.items.length))
  const rowH = rows <= 3 ? 62 : 50
  const chart = card.items.length
    ? `<div style="display:flex;flex:1;align-items:center;background:${PANEL};border:1px solid ${BORDER};border-radius:16px;padding:18px 22px">${barsBlock(card.items, CONTENT_W - 48, rowH, accent)}</div>`
    : ''
  return `
  <div style="display:flex;flex-direction:column;gap:16px;flex:1">
    ${headerRow(meta, accent, card.kpi)}
    ${card.caption ? `<div style="font-family:'IBM Plex Mono';font-size:18px;color:${MUTED}">${escapeHtml(card.caption)}</div>` : ''}
    ${chart}
  </div>`
}

function multiSeriesBody(
  meta: OgPageMeta,
  accent: string,
  card: Extract<OgCard, { kind: 'multiSeries' }>,
): string {
  const cols = Math.min(3, card.series.length)
  const gap = 12
  const colW = Math.floor((CONTENT_W - gap * (cols - 1)) / cols)
  const chartW = colW - 28
  const cells = card.series.slice(0, 3).map((line) => miniSeries(line, colW, chartW))
  return `
  <div style="display:flex;flex-direction:column;gap:14px;flex:1">
    ${headerRow(meta, accent, card.kpi)}
    <div style="font-family:'IBM Plex Mono';font-size:18px;color:${MUTED}">${escapeHtml(card.periodLabel)}</div>
    <div style="display:flex;gap:${gap}px;flex:1">${cells.join('')}</div>
  </div>`
}

function miniSeries(line: OgSeriesLine, colW: number, chartW: number): string {
  const unit = line.unit
    ? `<span style="font-family:'IBM Plex Mono';font-size:16px;color:${MUTED};margin-left:6px">${escapeHtml(line.unit)}</span>`
    : ''
  return `
    <div style="display:flex;flex-direction:column;width:${colW}px;background:${PANEL};border:1px solid ${BORDER};border-radius:16px;padding:14px 14px 10px">
      <div style="font-family:'IBM Plex Mono';font-size:16px;letter-spacing:1px;text-transform:uppercase;color:${MUTED}">${escapeHtml(line.label)}</div>
      <div style="display:flex;align-items:baseline;margin-top:6px">
        <span style="font-size:36px;font-weight:700;color:${FG};line-height:1">${escapeHtml(line.valueText)}</span>${unit}
      </div>
      ${line.changeText ? `<div style="margin-top:6px">${changeBadge({ changeText: line.changeText, changeTone: line.changeTone })}</div>` : ''}
      <div style="display:flex;margin-top:auto;padding-top:8px">${sparkPath(line.points, chartW, 120, line.stroke, true)}</div>
    </div>`
}

function mapBody(
  meta: OgPageMeta,
  accent: string,
  card: Extract<OgCard, { kind: 'map' }>,
): string {
  const mapW = 300
  const mapH = 340
  const barsW = CONTENT_W - mapW - 28
  return `
  <div style="display:flex;flex-direction:column;gap:14px;flex:1">
    ${headerRow(meta, accent, card.kpi)}
    ${card.caption ? `<div style="font-family:'IBM Plex Mono';font-size:18px;color:${MUTED}">${escapeHtml(card.caption)}</div>` : ''}
    <div style="display:flex;gap:16px;flex:1;align-items:stretch">
      <div style="display:flex;align-items:center;justify-content:center;width:${mapW}px;background:${PANEL};border:1px solid ${BORDER};border-radius:16px">${renderArgentinaMapSvg(card.regions, card.palette, mapW - 16, mapH)}</div>
      <div style="display:flex;flex:1;align-items:center;background:${PANEL};border:1px solid ${BORDER};border-radius:16px;padding:16px 18px">${barsBlock(card.items, barsW - 40, 48, accent)}</div>
    </div>
  </div>`
}

function tileKpi(tile: OgTile): string {
  if (tile.kind === 'kpi' || tile.kind === 'sparkline') {
    return `
      <div style="font-family:'IBM Plex Mono';font-size:15px;letter-spacing:1.4px;text-transform:uppercase;color:${MUTED}">${escapeHtml(tile.label)}</div>
      <div style="display:flex;align-items:baseline;margin-top:6px">
        <span style="font-size:36px;font-weight:700;color:${FG};line-height:1">${escapeHtml(tile.valueText)}</span>
        ${tile.unit ? `<span style="font-family:'IBM Plex Mono';font-size:16px;color:${MUTED};margin-left:6px">${escapeHtml(tile.unit)}</span>` : ''}
      </div>
      ${tile.changeText || tile.changeAbsText ? `<div style="margin-top:6px">${changeBadge(tile)}</div>` : ''}`
  }
  return `<div style="font-family:'IBM Plex Mono';font-size:15px;letter-spacing:1.4px;text-transform:uppercase;color:${MUTED};margin-bottom:8px">${escapeHtml(tile.label)}</div>`
}

function tilesBody(meta: OgPageMeta, accent: string, tiles: OgTile[]): string {
  const shown = tiles.slice(0, 4)
  const cols = shown.length <= 3 ? shown.length : 2
  const rows = Math.ceil(shown.length / Math.max(cols, 1))
  const gap = 12
  const width = Math.floor((CONTENT_W - gap * (cols - 1)) / Math.max(cols, 1))
  const height = rows === 1 ? 300 : 168
  const cells = shown.map((tile) => {
    let extra = ''
    if (tile.kind === 'sparkline') {
      extra = `<div style="display:flex;margin-top:auto">${sparkPath(tile.points, width - 32, 56, tile.stroke ?? accent, true)}</div>`
    } else if (tile.kind === 'bars') {
      extra = `<div style="display:flex;margin-top:auto">${barsBlock(tile.items.slice(0, 4), width - 32, 26, accent, 15)}</div>`
    } else if (tile.kind === 'kpi' && tile.caption) {
      extra = `<div style="margin-top:auto;font-size:16px;color:${FG};line-clamp:2">${escapeHtml(tile.caption)}</div>`
    }
    return `<div style="display:flex;flex-direction:column;width:${width}px;height:${height}px;background:${PANEL};border:1px solid ${BORDER};border-radius:16px;padding:14px 16px;overflow:hidden">${tileKpi(tile)}${extra}</div>`
  })
  return `
  <div style="display:flex;flex-direction:column;gap:14px;flex:1">
    ${headerRow(meta, accent)}
    <div style="display:flex;flex-wrap:wrap;gap:${gap}px">${cells.join('')}</div>
  </div>`
}

function bodyFor(meta: OgPageMeta, accent: string, card: OgCard): string {
  switch (card.kind) {
    case 'series':
      return seriesBody(meta, accent, card)
    case 'ranking':
      return rankingBody(meta, accent, card)
    case 'multiSeries':
      return multiSeriesBody(meta, accent, card)
    case 'map':
      return mapBody(meta, accent, card)
    case 'tiles':
      return card.tiles.length ? tilesBody(meta, accent, card.tiles) : textOnlyBody(meta, accent)
    case 'text':
      return textOnlyBody(meta, accent)
  }
}

/** Full OG HTML string for Takumi (1200×630). */
export function renderOgMarkup(
  meta: OgPageMeta,
  card: OgCard,
  options: OgRenderOptions,
): string {
  const host = options.siteUrl.replace(/^https?:\/\//, '')
  const body = bodyFor(meta, options.accent, card)

  return `
<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:28px 40px 24px;background:radial-gradient(circle at 0% 0%, ${withAlpha(options.accent, 0.18)} 0%, rgba(243,243,241,0) 42%), radial-gradient(circle at 100% 0%, rgba(139,92,246,0.1) 0%, rgba(243,243,241,0) 38%), #f3f3f1;color:${FG};font-family:'IBM Plex Sans'">
  <div style="display:flex;justify-content:space-between;align-items:center;font-family:'IBM Plex Mono';text-transform:uppercase;color:${MUTED}">
    <div style="display:flex;align-items:center;gap:12px;font-size:20px;letter-spacing:2px">
      <div style="width:12px;height:12px;border-radius:9999px;background:${options.accent}"></div>
      <span style="color:${FG};font-weight:700">ArgentinaDatos</span>
      <span style="color:${options.accent};font-weight:700">Dashboard</span>
    </div>
    <span style="font-size:18px;letter-spacing:1px;color:${FG}">Datos al ${escapeHtml(options.buildDateLabel)}</span>
  </div>
  ${body}
  <div style="display:flex;justify-content:flex-end;align-items:center;font-family:'IBM Plex Mono';font-size:18px;letter-spacing:2px;text-transform:uppercase;color:${MUTED};border-top:1px solid ${BORDER};padding-top:12px">
    <span style="color:${FG};font-weight:700">${escapeHtml(host)}</span>
  </div>
</div>`
}
