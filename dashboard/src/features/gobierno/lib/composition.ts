import { provinciaLabel, UNKNOWN_PROVINCIA } from '@/features/gobierno/lib/provincias'

export interface CompositionMember {
  bloque: string
  provincia: string
}

export interface ProvinciaCount {
  provincia: string
  cantidad: number
}

export const OTHER_BLOQUES_LABEL = 'Otros'
const NO_BLOQUE_LABEL = 'Sin bloque'

function bloqueLabel(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ') || NO_BLOQUE_LABEL
}

function memberProvincia(raw: string): string {
  return raw === '—' ? UNKNOWN_PROVINCIA : provinciaLabel(raw)
}

/** Members per provincia, sorted desc (ties alphabetical). */
export function countByProvincia(members: CompositionMember[]): ProvinciaCount[] {
  const counts = new Map<string, number>()
  for (const m of members) {
    const provincia = memberProvincia(m.provincia)
    counts.set(provincia, (counts.get(provincia) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([provincia, cantidad]) => ({ provincia, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad || a.provincia.localeCompare(b.provincia, 'es'))
}

export interface ProvinciaBloqueMatrix {
  /** Row labels, sorted by members desc. */
  provincias: string[]
  /** Column labels: top bloques by size, plus "Otros" when folded. */
  bloques: string[]
  cells: Array<{ provincia: string; bloque: string; cantidad: number }>
  max: number
  /** Bloques folded into "Otros" (for tooltip context). */
  otros: string[]
}

/**
 * Provincia × bloque member counts. Keeps the `topN` largest bloques and folds
 * the rest into a single "Otros" column so the matrix stays readable.
 */
export function buildProvinciaBloqueMatrix(
  members: CompositionMember[],
  topN = 8,
): ProvinciaBloqueMatrix {
  const bloqueTotals = new Map<string, number>()
  for (const m of members) {
    const bloque = bloqueLabel(m.bloque)
    bloqueTotals.set(bloque, (bloqueTotals.get(bloque) ?? 0) + 1)
  }
  const ranked = Array.from(bloqueTotals.entries()).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'),
  )
  // Folding a single bloque into "Otros" hides a name for no gain.
  const fold = ranked.length > topN + 1
  const kept = fold ? ranked.slice(0, topN).map(([b]) => b) : ranked.map(([b]) => b)
  const keptSet = new Set(kept)
  const otros = fold ? ranked.slice(topN).map(([b]) => b) : []

  const byCell = new Map<string, number>()
  for (const m of members) {
    const raw = bloqueLabel(m.bloque)
    const bloque = keptSet.has(raw) ? raw : OTHER_BLOQUES_LABEL
    const provincia = memberProvincia(m.provincia)
    const key = `${provincia}\u0000${bloque}`
    byCell.set(key, (byCell.get(key) ?? 0) + 1)
  }

  const cells = Array.from(byCell.entries()).map(([key, cantidad]) => {
    const [provincia, bloque] = key.split('\u0000') as [string, string]
    return { provincia, bloque, cantidad }
  })

  return {
    provincias: countByProvincia(members).map((p) => p.provincia),
    bloques: fold ? [...kept, OTHER_BLOQUES_LABEL] : kept,
    cells,
    max: cells.reduce((mx, c) => Math.max(mx, c.cantidad), 0),
    otros,
  }
}
