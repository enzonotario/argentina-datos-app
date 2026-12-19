import { differenceInCalendarDays, parseISO } from 'date-fns'
import type { Presidente } from '@/types/gobierno'

export interface MandatoPeriodo {
  nombre: string
  inicio: string
  fin: string
  partido: string
  etiqueta: string
  inicioSerie: string
  finSerie: string
}

function mesCategoria(fecha: string): string {
  return `${fecha.slice(0, 7)}-01`
}

function normalizeName(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

const ETIQUETAS: Array<{ test: (n: string, inicio: string) => boolean; etiqueta: string }> = [
  { test: (n) => n.includes('rua'), etiqueta: 'De la Rúa' },
  { test: (n) => n.includes('duhalde'), etiqueta: 'Duhalde' },
  { test: (n) => n.includes('nestor') && n.includes('kirchner'), etiqueta: 'Néstor Kirchner' },
  {
    test: (n, inicio) => n.includes('cristina') && inicio.startsWith('2007'),
    etiqueta: 'Cristina Fernández I',
  },
  { test: (n) => n.includes('cristina'), etiqueta: 'Cristina Fernández II' },
  { test: (n) => n.includes('macri'), etiqueta: 'Macri' },
  { test: (n) => n.includes('alberto') && n.includes('fernandez'), etiqueta: 'Alberto F.' },
  { test: (n) => n.includes('milei'), etiqueta: 'Milei' },
]

function etiquetaMandato(nombre: string, inicio: string): string {
  const n = normalizeName(nombre)
  return ETIQUETAS.find((item) => item.test(n, inicio))?.etiqueta ?? nombre
}

/** Presidential terms overlapping a monthly series, merged across short gaps. */
export function mandatosEnSerie(
  presidentes: readonly Presidente[],
  fechas: readonly string[],
): MandatoPeriodo[] {
  if (!fechas.length) return []
  const primera = fechas[0]!
  const ultima = fechas[fechas.length - 1]!
  const seen = new Set<string>()
  const raw: Array<{
    nombre: string
    inicio: string
    fin: string
    partido: string
  }> = []

  for (const presidente of presidentes) {
    if (!presidente.inicio) continue
    const key = `${presidente.nombre}|${presidente.inicio}`
    if (seen.has(key)) continue
    seen.add(key)
    const fin = presidente.fin || ultima
    if (fin < primera || presidente.inicio > ultima) continue
    if (differenceInCalendarDays(parseISO(fin), parseISO(presidente.inicio)) < 20) {
      continue
    }
    raw.push({
      nombre: presidente.nombre,
      inicio: presidente.inicio,
      fin,
      partido: presidente.partido,
    })
  }

  raw.sort((a, b) => a.inicio.localeCompare(b.inicio))
  const merged: typeof raw = []
  for (const periodo of raw) {
    const prev = merged[merged.length - 1]
    if (
      prev &&
      prev.nombre === periodo.nombre &&
      differenceInCalendarDays(parseISO(prev.fin), parseISO(prev.inicio)) < 300
    ) {
      prev.fin = periodo.fin
      continue
    }
    merged.push({ ...periodo })
  }

  return merged
    .map((periodo) => {
      const inicioMes = mesCategoria(periodo.inicio < primera ? primera : periodo.inicio)
      const finMes = mesCategoria(periodo.fin > ultima ? ultima : periodo.fin)
      const inicioSerie = fechas.find((fecha) => fecha >= inicioMes) ?? primera
      const finSerie = [...fechas].reverse().find((fecha) => fecha <= finMes) ?? ultima
      if (inicioSerie > finSerie) return null
      return {
        ...periodo,
        etiqueta: etiquetaMandato(periodo.nombre, periodo.inicio),
        inicioSerie,
        finSerie,
      }
    })
    .filter((p): p is MandatoPeriodo => p != null)
}
