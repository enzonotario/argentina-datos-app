export type ChoroplethScale = 'linear' | 'quantile' | 'log'

/**
 * Named ramps. Sequential: `blues`, `greenToRed` (low = better), `redToGreen`
 * (high = better). Diverging: `deficitSurplus` (red negative, green positive).
 */
export type ChoroplethPalette =
  | 'blues'
  | 'greenToRed'
  | 'redToGreen'
  | 'deficitSurplus'

/**
 * Sequential choropleth ramps, low → high.
 * `greenToRed` / `redToGreen` share a muted green–yellow–red scale with
 * distinct lightness steps so magnitude stays readable without relying on hue.
 */
const CHOROPLETH_PALETTES: Record<
  Exclude<ChoroplethPalette, 'redToGreen'>,
  { light: readonly string[]; dark: readonly string[] }
> = {
  blues: {
    light: ['#e8eefc', '#3b6ef5', '#1e3a8a'],
    dark: ['#1e293b', '#1d4ed8', '#93c5fd'],
  },
  greenToRed: {
    light: ['#c5d6a8', '#d4cc70', '#d0a24a', '#c16d40', '#8e3a35'],
    dark: ['#4e7a54', '#9a9442', '#c0943c', '#c2683e', '#c05650'],
  },
  deficitSurplus: {
    light: ['#b91c1c', '#f4f4f5', '#15803d'],
    dark: ['#f87171', '#334155', '#4ade80'],
  },
}

export function choroplethPaletteColors(
  palette: ChoroplethPalette,
  isDark: boolean,
): string[] {
  if (palette === 'deficitSurplus') {
    const ramp = isDark
      ? CHOROPLETH_PALETTES.deficitSurplus.dark
      : CHOROPLETH_PALETTES.deficitSurplus.light
    return [...ramp]
  }
  const key = palette === 'redToGreen' ? 'greenToRed' : palette
  const ramp = isDark
    ? CHOROPLETH_PALETTES[key].dark
    : CHOROPLETH_PALETTES[key].light
  return palette === 'redToGreen' ? [...ramp].reverse() : [...ramp]
}

export interface ChoroplethPiece {
  min: number
  max: number
  label?: string
}

function finiteValues(values: Array<number | null | undefined>): number[] {
  return values.filter((v): v is number => v != null && Number.isFinite(v))
}

/** Quantile breakpoints over finite values, inclusive of min/max. */
export function quantileBreaks(values: number[], buckets: number): number[] {
  const sorted = [...values].sort((a, b) => a - b)
  if (sorted.length === 0) return [0, 1]
  const n = Math.max(2, buckets)
  const breaks: number[] = [sorted[0]!]
  for (let i = 1; i < n; i++) {
    const idx = Math.min(
      sorted.length - 1,
      Math.round((i / n) * (sorted.length - 1)),
    )
    const next = sorted[idx]!
    if (next > breaks[breaks.length - 1]!) breaks.push(next)
  }
  const last = sorted[sorted.length - 1]!
  if (last > breaks[breaks.length - 1]!) breaks.push(last)
  if (breaks.length === 1) breaks.push(breaks[0]! + 1)
  return breaks
}

export function piecesFromBreaks(breaks: number[]): ChoroplethPiece[] {
  const pieces: ChoroplethPiece[] = []
  for (let i = 0; i < breaks.length - 1; i++) {
    pieces.push({ min: breaks[i]!, max: breaks[i + 1]! })
  }
  return pieces
}

export function colorDomain(values: Array<number | null | undefined>): {
  min: number
  max: number
  finite: number[]
} {
  const finite = finiteValues(values)
  if (finite.length === 0) return { min: 0, max: 1, finite }
  return {
    min: Math.min(...finite),
    max: Math.max(...finite),
    finite,
  }
}

/** Map a raw value onto the scale used for coloring (log compresses skew). */
export function scaleValue(
  value: number,
  scale: ChoroplethScale,
): number {
  if (scale === 'log') return Math.log10(Math.max(value, 0) + 1)
  return value
}

export function unscaleValue(
  value: number,
  scale: ChoroplethScale,
): number {
  if (scale === 'log') return 10 ** value - 1
  return value
}

/** Default percentile of |value| used as the robust color-scale cap. */
export const ROBUST_CAP_PERCENTILE = 0.9

/**
 * Floor on |t| for any nonzero value so small magnitudes stay visibly
 * tinted instead of washing out to the diverging midpoint.
 */
export const ROBUST_MIN_INTENSITY = 0.15

/**
 * Inclusive percentile of a sample already sorted ascending.
 * Empty samples return 0.
 */
export function percentileSorted(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  const clamped = Math.min(1, Math.max(0, p))
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.floor(clamped * (sorted.length - 1))),
  )
  return sorted[idx]!
}

/**
 * Robust magnitude cap: percentile of |v| across finite values.
 * Falls back to max |v| when the percentile is 0 (mostly zeros).
 */
export function robustAbsCap(
  values: Array<number | null | undefined>,
  percentile = ROBUST_CAP_PERCENTILE,
): number {
  const abs = finiteValues(values)
    .map((value) => Math.abs(value))
    .sort((a, b) => a - b)
  if (abs.length === 0) return 1
  const cap = percentileSorted(abs, percentile)
  if (cap > 0) return cap
  return Math.max(abs[abs.length - 1]!, 1e-9)
}

export interface RobustColorScaleOptions {
  /** Signed scale centered at 0. Default false (sequential, low → high). */
  diverging?: boolean
  percentile?: number
  minIntensity?: number
}

export interface RobustColorScale {
  cap: number
  min: number
  max: number
  diverging: boolean
  minIntensity: number
  /** Transformed color coordinate, or null when the input has no data. */
  transform: (value: number | null | undefined) => number | null
}

function applyMinIntensity(magnitude: number, minIntensity: number): number {
  if (!(magnitude > 0)) return 0
  return Math.min(1, Math.max(minIntensity, magnitude))
}

/**
 * Compress magnitude with sqrt against a robust cap, then clamp to the
 * unit interval. Diverging: t = sign(v) * sqrt(|v| / cap), with a minimum
 * visible intensity for any nonzero v. Sequential uses the same cap on
 * nonnegative values. Null / non-finite stay null so the map can paint gray.
 */
export function robustColorScale(
  values: Array<number | null | undefined>,
  options: RobustColorScaleOptions = {},
): RobustColorScale {
  const diverging = options.diverging === true
  const minIntensity = options.minIntensity ?? ROBUST_MIN_INTENSITY
  const cap = robustAbsCap(values, options.percentile ?? ROBUST_CAP_PERCENTILE)

  const transform = (value: number | null | undefined): number | null => {
    if (value == null || !Number.isFinite(value)) return null
    if (value === 0) return 0
    if (diverging) {
      const t = applyMinIntensity(
        Math.sqrt(Math.abs(value) / cap),
        minIntensity,
      )
      return value < 0 ? -t : t
    }
    if (value < 0) return 0
    return applyMinIntensity(Math.sqrt(value / cap), minIntensity)
  }

  return {
    cap,
    min: diverging ? -1 : 0,
    max: 1,
    diverging,
    minIntensity,
    transform,
  }
}

type Coord = number[] | Coord[]

function walkCoords(coords: unknown, visit: (lon: number, lat: number) => void) {
  if (!Array.isArray(coords) || coords.length === 0) return
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    visit(coords[0], coords[1])
    return
  }
  for (const child of coords as Coord[]) walkCoords(child, visit)
}

/**
 * Keep the map on mainland Argentina plus Tierra del Fuego and Malvinas.
 * Polygon parts south of `minLat` (Antarctic claim) or east of `maxLon`
 * (South Georgia and South Sandwich) are clipped; a feature is dropped only
 * when no part remains, so every province stays visible.
 */
export function withoutPolarFeatures<
  T extends { geometry?: { type?: string; coordinates?: unknown } },
>(features: T[], minLat = -60, maxLon = -50): T[] {
  const inside = (part: unknown) => {
    let ok = true
    walkCoords(part, (lon, lat) => {
      if (lat < minLat || lon > maxLon) ok = false
    })
    return ok
  }
  const out: T[] = []
  for (const feature of features) {
    const geometry = feature.geometry
    if (geometry?.type === 'MultiPolygon' && Array.isArray(geometry.coordinates)) {
      const parts = (geometry.coordinates as unknown[]).filter(inside)
      if (parts.length === 0) continue
      if (parts.length === geometry.coordinates.length) {
        out.push(feature)
      } else {
        out.push({ ...feature, geometry: { ...geometry, coordinates: parts } })
      }
      continue
    }
    if (inside(geometry?.coordinates)) out.push(feature)
  }
  return out
}

/**
 * Geographic bounds for map layout. Points south of `minLat` are ignored so
 * polar claims do not shrink the mainland into a speck.
 */
export function boundingCoordsFromFeatures(
  features: Array<{ geometry?: { coordinates?: unknown } }>,
  minLat = -60,
): [[number, number], [number, number]] | undefined {
  let minLon = Infinity
  let maxLon = -Infinity
  let south = Infinity
  let north = -Infinity
  for (const feature of features) {
    walkCoords(feature.geometry?.coordinates, (lon, lat) => {
      if (lat < minLat) return
      minLon = Math.min(minLon, lon)
      maxLon = Math.max(maxLon, lon)
      south = Math.min(south, lat)
      north = Math.max(north, lat)
    })
  }
  if (!Number.isFinite(minLon) || !Number.isFinite(maxLon)) return undefined
  const padLon = Math.max(0.4, (maxLon - minLon) * 0.02)
  const padLat = Math.max(0.4, (north - south) * 0.02)
  return [
    [minLon - padLon, north + padLat],
    [maxLon + padLon, south - padLat],
  ]
}
