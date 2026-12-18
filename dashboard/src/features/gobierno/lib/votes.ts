/**
 * Vote grouping for a single acta (ported from the Observable senadoActasUtils).
 * Senate vote rows carry only the senator name, so provincia / bloque come
 * from joining with the /senado/senadores list by normalized name and date.
 */
import { normalizeText, provinciaLabel, UNKNOWN_PROVINCIA } from '@/features/gobierno/lib/provincias'
import type { Senador } from '@/types/gobierno'

export const VOTE_KEYS = [
  'afirmativo',
  'negativo',
  'abstencion',
  'ausente',
  'no_emite',
  'otro',
] as const

export type VoteKey = (typeof VOTE_KEYS)[number]

export const VOTE_LABELS: Record<VoteKey, string> = {
  afirmativo: 'Afirmativo',
  negativo: 'Negativo',
  abstencion: 'Abstención',
  ausente: 'Ausente',
  no_emite: 'No emite',
  otro: 'Otro',
}

/**
 * Hex mirrors of the Tailwind classes used by `VoteResultBar`
 * (emerald-600/500, red-600/500, amber-500, zinc-400/600). ECharts needs
 * concrete colors, so keep both in sync.
 */
const VOTE_COLORS: Record<VoteKey, { light: string; dark: string }> = {
  afirmativo: { light: '#059669', dark: '#10b981' },
  negativo: { light: '#dc2626', dark: '#ef4444' },
  abstencion: { light: '#f59e0b', dark: '#f59e0b' },
  ausente: { light: '#a1a1aa', dark: '#52525b' },
  no_emite: { light: '#0284c7', dark: '#0ea5e9' },
  otro: { light: '#8b5cf6', dark: '#a78bfa' },
}

export function isDarkTheme(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
}

export function voteColor(key: VoteKey, dark = isDarkTheme()): string {
  return dark ? VOTE_COLORS[key].dark : VOTE_COLORS[key].light
}

/** Map a normalized vote string (see `normalizeSenadoVoto`) to a chart key. */
export function voteKey(voto: string): VoteKey {
  const v = normalizeText(voto)
  if (v === 'afirmativo' || v === 'si') return 'afirmativo'
  if (v === 'negativo' || v === 'no') return 'negativo'
  if (v === 'abstencion') return 'abstencion'
  if (v === 'ausente') return 'ausente'
  if (v === 'no emite') return 'no_emite'
  return 'otro'
}

export type VoteCounts = Record<VoteKey, number>

export function emptyVoteCounts(): VoteCounts {
  return { afirmativo: 0, negativo: 0, abstencion: 0, ausente: 0, no_emite: 0, otro: 0 }
}

export interface EnrichedVote {
  nombre: string
  voto: VoteKey
  provincia: string
  bloque: string
}

export interface VoteGroupRow {
  label: string
  total: number
  counts: VoteCounts
}

const NO_BLOQUE = 'Sin bloque'

function splitName(nombre: string): { surname: string; given: string[] } {
  const [surname = '', given = ''] = nombre.split(',', 2)
  return {
    surname: normalizeText(surname),
    given: normalizeText(given).split(' ').filter(Boolean),
  }
}

function periodCovers(s: Senador, day: string): boolean {
  const periods = [s.periodoReal, s.periodoLegal]
  return periods.some((p) => {
    if (!p?.inicio) return false
    return p.inicio.slice(0, 10) <= day && (!p.fin || p.fin.slice(0, 10) >= day)
  })
}

function pickForDate(candidates: Senador[], day: string): Senador | undefined {
  if (candidates.length <= 1) return candidates[0]
  const covering = candidates.find((s) => periodCovers(s, day))
  if (covering) return covering
  // Otherwise the most recent mandate that started before the vote.
  const started = candidates
    .filter((s) => (s.periodoLegal?.inicio ?? s.periodoReal?.inicio ?? '') <= day)
    .sort((a, b) =>
      (b.periodoLegal?.inicio ?? b.periodoReal?.inicio ?? '').localeCompare(
        a.periodoLegal?.inicio ?? a.periodoReal?.inicio ?? '',
      ),
    )
  return started[0] ?? candidates[0]
}

export interface SenadorIndex {
  lookup: (nombre: string, fecha: string) => Senador | undefined
}

/**
 * Name index over every senator record. Exact normalized match first, then
 * same surname with at least one shared given name ("Coto, Agustín" vs
 * "Coto, Agustín Pedro"). Ties resolve to the mandate covering the vote date.
 */
export function buildSenadorIndex(senadores: Senador[]): SenadorIndex {
  const byFull = new Map<string, Senador[]>()
  const bySurname = new Map<string, Senador[]>()
  for (const s of senadores) {
    const full = normalizeText(s.nombre)
    byFull.set(full, [...(byFull.get(full) ?? []), s])
    const { surname } = splitName(s.nombre)
    if (surname) bySurname.set(surname, [...(bySurname.get(surname) ?? []), s])
  }

  return {
    lookup(nombre, fecha) {
      const day = fecha.slice(0, 10)
      const exact = byFull.get(normalizeText(nombre))
      if (exact?.length) return pickForDate(exact, day)
      const { surname, given } = splitName(nombre)
      const sameSurname = bySurname.get(surname) ?? []
      const fuzzy = sameSurname.filter((s) => {
        const other = splitName(s.nombre).given
        return given.some((g) => other.includes(g))
      })
      return pickForDate(fuzzy, day)
    },
  }
}

export function enrichSenadoVotes(
  votos: Array<{ nombre: string; voto: string }>,
  fecha: string,
  index: SenadorIndex,
): EnrichedVote[] {
  return votos.map((v) => {
    const s = index.lookup(v.nombre, fecha)
    return {
      nombre: v.nombre,
      voto: voteKey(v.voto),
      provincia: s?.provincia ? provinciaLabel(s.provincia) : UNKNOWN_PROVINCIA,
      bloque: (s?.bloque?.trim() || s?.partido?.trim() || NO_BLOQUE).replace(/\s+/g, ' '),
    }
  })
}

/** Vote counts per group, sorted by total desc (ties alphabetical). */
export function groupVotes(
  votes: EnrichedVote[],
  by: 'provincia' | 'bloque',
): VoteGroupRow[] {
  const groups = new Map<string, VoteGroupRow>()
  for (const v of votes) {
    const label = v[by]
    const row = groups.get(label) ?? { label, total: 0, counts: emptyVoteCounts() }
    row.total += 1
    row.counts[v.voto] += 1
    groups.set(label, row)
  }
  return Array.from(groups.values()).sort(
    (a, b) => b.total - a.total || a.label.localeCompare(b.label, 'es'),
  )
}

/** Vote keys with at least one vote, in canonical order. */
export function presentVoteKeys(votes: Array<{ voto: VoteKey }>): VoteKey[] {
  const seen = new Set(votes.map((v) => v.voto))
  return VOTE_KEYS.filter((k) => seen.has(k))
}
