import {
  SEARCH_INDEX,
  type SearchEntry,
  type SearchKind,
} from '@/features/search/search-index'

/** Strip accents and punctuation so "inflación" and "inflacion" compare equal. */
export function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/ +/g, ' ')
}

/**
 * Query-token expansions. A token matches if any alternative is found in the
 * title, section, or keywords. Add a row when a short alias should find a
 * family of titles (the titles themselves do not need the alias as a keyword).
 */
const EXPANSIONS: Record<string, readonly string[]> = {
  dolar: ['dolar', 'blue', 'mep', 'ccl'],
  ipc: ['ipc', 'inflacion'],
  cpi: ['cpi', 'ipc', 'inflacion'],
  rp: ['rp', 'riesgo pais', 'embi'],
  embi: ['embi', 'riesgo pais', 'rp'],
}

const GROUP_ORDER: SearchKind[] = ['page', 'panel', 'card', 'dataset']
const GROUP_LIMIT = 12

interface Prepared {
  entry: SearchEntry
  index: number
  title: string
  section: string
  keywords: string
}

const PREPARED: Prepared[] = SEARCH_INDEX.map((entry, index) => ({
  entry,
  index,
  title: fold(entry.title),
  section: fold(entry.section),
  keywords: fold(entry.keywords.join(' ')),
}))

function tokenMatches(item: Prepared, token: string): boolean {
  const alternatives = EXPANSIONS[token] ?? [token]
  return alternatives.some(
    (alternative) =>
      alternative.length > 0 &&
      (item.title.includes(alternative) ||
        item.section.includes(alternative) ||
        item.keywords.includes(alternative)),
  )
}

/** Title prefix beats a title substring, which beats a keyword or synonym hit. */
function rank(item: Prepared, query: string, tokens: string[]): number {
  if (item.title.startsWith(query)) return 300
  if (item.title.includes(query)) return 200
  if (tokens.every((token) => item.title.includes(token))) return 200
  return 100
}

export function searchEntries(raw: string): SearchEntry[] {
  const query = fold(raw)
  if (!query) {
    return PREPARED.filter((item) => item.entry.kind === 'page').map((item) => item.entry)
  }

  const tokens = query.split(' ')
  const matched: Array<{ item: Prepared; score: number }> = []
  for (const item of PREPARED) {
    if (!tokens.every((token) => tokenMatches(item, token))) continue
    matched.push({ item, score: rank(item, query, tokens) })
  }

  const results: SearchEntry[] = []
  for (const kind of GROUP_ORDER) {
    const group = matched.filter((row) => row.item.entry.kind === kind)
    group.sort((a, b) => b.score - a.score || a.item.index - b.item.index)
    for (const row of group.slice(0, GROUP_LIMIT)) results.push(row.item.entry)
  }
  return results
}
