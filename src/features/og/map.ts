/**
 * Cheap SVG choropleth of Argentina provinces for OG images.
 * Geometry comes from the committed simplified GeoJSON (no runtime map library).
 */
import provinciasGeo from '@/features/territorio/data/provincias.json'
import type { OgMapRegion } from '@/features/og/types'

type Ring = Array<[number, number]>

interface GeoFeature {
  properties: { id: string; nombre?: string }
  geometry: {
    type: string
    coordinates: unknown
  }
}

const GEO = provinciasGeo as { features: GeoFeature[] }

/** Drop Antarctic claim polygons so the mainland fills the OG map. */
const MIN_LAT = -56.2

function asRing(raw: unknown): Ring {
  if (!Array.isArray(raw)) return []
  const ring: Ring = []
  for (const pt of raw) {
    if (!Array.isArray(pt) || pt.length < 2) continue
    const x = Number(pt[0])
    const y = Number(pt[1])
    if (Number.isFinite(x) && Number.isFinite(y)) ring.push([x, y])
  }
  if (ring.length && ring.every(([, lat]) => lat < MIN_LAT)) return []
  return ring
}

function ringsOf(geometry: GeoFeature['geometry']): Ring[] {
  if (geometry.type === 'Polygon' && Array.isArray(geometry.coordinates)) {
    return geometry.coordinates.map(asRing).filter((r) => r.length >= 3)
  }
  if (geometry.type === 'MultiPolygon' && Array.isArray(geometry.coordinates)) {
    const rings: Ring[] = []
    for (const poly of geometry.coordinates) {
      if (!Array.isArray(poly)) continue
      for (const ring of poly) {
        const parsed = asRing(ring)
        if (parsed.length >= 3) rings.push(parsed)
      }
    }
    return rings
  }
  return []
}

/** Keep small rings intact; decimate large ones so SVG stays cheap. */
function simplifyRing(ring: Ring): Ring {
  if (ring.length <= 24) return ring
  const step = ring.length > 180 ? 4 : ring.length > 80 ? 3 : 2
  const out: Ring = [ring[0]!]
  for (let i = step; i < ring.length - 1; i += step) out.push(ring[i]!)
  const last = ring[ring.length - 1]!
  const prev = out[out.length - 1]!
  if (prev[0] !== last[0] || prev[1] !== last[1]) out.push(last)
  return out
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function hexToRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a)
  const [br, bg, bb] = hexToRgb(b)
  const r = Math.round(lerp(ar, br, t))
  const g = Math.round(lerp(ag, bg, t))
  const bl = Math.round(lerp(ab, bb, t))
  return `rgb(${r},${g},${bl})`
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function colorFor(
  value: number | null,
  palette: 'blues' | 'greenToRed' | 'deficitSurplus',
  min: number,
  max: number,
  absP90: number,
): string {
  if (value == null || !Number.isFinite(value)) return '#d6d3d1'
  if (palette === 'deficitSurplus') {
    const scale = absP90 || 1
    const t = Math.max(-1, Math.min(1, Math.sign(value) * Math.sqrt(Math.abs(value) / scale)))
    if (t < 0) return mixHex('#f4f4f5', '#b91c1c', Math.abs(t))
    return mixHex('#f4f4f5', '#15803d', t)
  }
  const span = max - min || 1
  const t = 0.22 + 0.78 * clamp01((value - min) / span)
  if (palette === 'greenToRed') {
    if (t < 0.55) return mixHex('#c5d6a8', '#d0a24a', (t - 0.22) / 0.33)
    return mixHex('#d0a24a', '#8e3a35', (t - 0.55) / 0.45)
  }
  return mixHex('#bfdbfe', '#1e3a8a', t)
}

function percentile(values: number[], p: number): number {
  if (!values.length) return 1
  const sorted = [...values].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * p)))
  return sorted[idx]!
}

/** Project lon/lat rings into an SVG that fills `width` × `height`. */
export function renderArgentinaMapSvg(
  regions: OgMapRegion[],
  palette: 'blues' | 'greenToRed' | 'deficitSurplus',
  width: number,
  height: number,
): string {
  const byId = new Map(regions.map((r) => [r.id, r.value]))
  const finite = regions
    .map((r) => r.value)
    .filter((v): v is number => v != null && Number.isFinite(v))
  const min = finite.length ? Math.min(...finite) : 0
  const max = finite.length ? Math.max(...finite) : 1
  const absP90 = percentile(
    finite.map((v) => Math.abs(v)),
    0.9,
  )

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  const prepared = GEO.features.map((feature) => {
    const rings = ringsOf(feature.geometry).map(simplifyRing)
    for (const ring of rings) {
      for (const [x, y] of ring) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
    return { id: feature.properties.id, rings }
  })

  const midLat = ((minY + maxY) / 2) * (Math.PI / 180)
  const kx = Math.cos(midLat) || 1
  const geoW = (maxX - minX) * kx || 1
  const geoH = maxY - minY || 1
  const pad = 6
  const scale = Math.min((width - pad * 2) / geoW, (height - pad * 2) / geoH)
  const ox = (width - geoW * scale) / 2
  const oy = (height - geoH * scale) / 2

  const project = (lon: number, lat: number): [number, number] => {
    const x = ox + (lon - minX) * kx * scale
    const y = oy + (maxY - lat) * scale
    return [x, y]
  }

  const paths: string[] = []
  for (const feature of prepared) {
    const fill = colorFor(byId.get(feature.id) ?? null, palette, min, max, absP90)
    const d = feature.rings
      .map((ring) => {
        const cmds = ring.map(([lon, lat], i) => {
          const [x, y] = project(lon, lat)
          return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
        })
        return `${cmds.join(' ')} Z`
      })
      .join(' ')
    if (!d) continue
    paths.push(
      `<path d="${d}" fill="${fill}" stroke="#f8fafc" stroke-width="0.8" stroke-linejoin="round"/>`,
    )
  }

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">${paths.join('')}</svg>`
}
