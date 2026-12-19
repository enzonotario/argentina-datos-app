export type ChoroplethScale = 'linear' | 'quantile' | 'log'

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

type Coord = number[] | Coord[]

function walkCoords(coords: unknown, visit: (lon: number, lat: number) => void) {
  if (!Array.isArray(coords) || coords.length === 0) return
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    visit(coords[0], coords[1])
    return
  }
  for (const child of coords as Coord[]) walkCoords(child, visit)
}

function featureMinLat(feature: { geometry?: { coordinates?: unknown } }): number {
  let south = Infinity
  walkCoords(feature.geometry?.coordinates, (_lon, lat) => {
    south = Math.min(south, lat)
  })
  return south
}

/** Drop polar features (e.g. Antarctic claims) from a map collection. */
export function withoutPolarFeatures<T extends { geometry?: { coordinates?: unknown } }>(
  features: T[],
  minLat = -60,
): T[] {
  return features.filter((feature) => featureMinLat(feature) >= minLat)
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
