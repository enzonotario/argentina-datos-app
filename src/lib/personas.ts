/** Public portrait assets keyed by a normalized person name. */
export const PERSONA_IMAGE_BASE = 'https://api.argentinadatos.com/static/personas'

/** Display names that do not slugify to the published filename. */
const PERSONA_SLUG_OVERRIDES: Record<string, string> = {
  'Eduardo Enrique "Wado" de Pedro': 'wado-de-pedro',
}

const GENERIC_LABELS = new Set([
  'other',
  'otro',
  'otros',
  'si',
  'sí',
  'yes',
  'no',
  'none',
  'n/a',
  'na',
  '-',
  '—',
])

function normalizeQuotes(value: string): string {
  return value.replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'")
}

/**
 * URL slug for a person label: lowercase, accents stripped, quotes and other
 * punctuation removed, whitespace collapsed to hyphens.
 */
export function personaSlug(name: string): string {
  const trimmed = normalizeQuotes(name.trim())
  const override = PERSONA_SLUG_OVERRIDES[trimmed] ?? PERSONA_SLUG_OVERRIDES[name.trim()]
  if (override) return override

  return trimmed
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/["'`´]/g, '')
    .replace(/[^\p{L}\p{N}\s-]+/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Absolute JPEG URL for a person portrait, or null when the name yields no slug. */
export function personaImageUrl(name: string): string | null {
  const slug = personaSlug(name)
  if (!slug) return null
  return `${PERSONA_IMAGE_BASE}/${slug}.jpg`
}

/** Two-letter initials for the fallback avatar. */
export function personaInitials(name: string): string {
  const words = name
    .replace(/["'`´“”‘’«»]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) {
    return words[0]!.slice(0, 2).toLocaleUpperCase('es-AR')
  }
  const first = words[0]![0] ?? ''
  const last = words[words.length - 1]![0] ?? ''
  return `${first}${last}`.toLocaleUpperCase('es-AR')
}

/** True when a market option label names a person rather than a generic outcome. */
export function isPersonLabel(label: string | null | undefined): boolean {
  if (!label) return false
  const trimmed = label.trim()
  if (!trimmed || trimmed.includes('?') || /\d/.test(trimmed)) return false
  if (!/\p{L}/u.test(trimmed)) return false
  const key = trimmed
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
  if (GENERIC_LABELS.has(key) || GENERIC_LABELS.has(trimmed.toLowerCase())) return false
  if (/^person [a-z]{1,2}$/.test(key)) return false
  return true
}
