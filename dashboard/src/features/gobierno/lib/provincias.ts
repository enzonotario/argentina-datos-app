/**
 * Provincia name normalization for Congress datasets. Diputados ship names
 * without accents ("Cordoba"), the Senate ships the official long form
 * ("Tierra del Fuego, Antártida e Islas del Atlántico Sur"). Both map to one
 * short display label so charts and joins line up.
 */

export const UNKNOWN_PROVINCIA = 'Sin provincia'

/** Lowercase, strip accents and punctuation, collapse whitespace. */
export function normalizeText(text: string | null | undefined): string {
  if (!text) return ''
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const PROVINCIA_LABELS: Record<string, string> = {
  'buenos aires': 'Buenos Aires',
  'ciudad de buenos aires': 'CABA',
  'ciudad autonoma de buenos aires': 'CABA',
  caba: 'CABA',
  catamarca: 'Catamarca',
  chaco: 'Chaco',
  chubut: 'Chubut',
  cordoba: 'Córdoba',
  corrientes: 'Corrientes',
  'entre rios': 'Entre Ríos',
  formosa: 'Formosa',
  jujuy: 'Jujuy',
  'la pampa': 'La Pampa',
  'la rioja': 'La Rioja',
  mendoza: 'Mendoza',
  misiones: 'Misiones',
  neuquen: 'Neuquén',
  'rio negro': 'Río Negro',
  salta: 'Salta',
  'san juan': 'San Juan',
  'san luis': 'San Luis',
  'santa cruz': 'Santa Cruz',
  'santa fe': 'Santa Fe',
  'santiago del estero': 'Santiago del Estero',
  'tierra del fuego': 'Tierra del Fuego',
  'tierra del fuego antartida e islas del atlantico sur': 'Tierra del Fuego',
  tucuman: 'Tucumán',
}

/** Canonical short display label for a provincia name from any Congress source. */
export function provinciaLabel(raw: string | null | undefined): string {
  const key = normalizeText(raw)
  if (!key) return UNKNOWN_PROVINCIA
  if (PROVINCIA_LABELS[key]) return PROVINCIA_LABELS[key]
  if (key.startsWith('tierra del fuego')) return 'Tierra del Fuego'
  return raw?.trim() || UNKNOWN_PROVINCIA
}
