import type {
  DelitoMetrica,
  DelitoUnidad,
  DelitosYear,
} from '@/types/seguridad'
import { DELITO_TIPO_TODOS } from '@/types/seguridad'

export function delitoMetricValue(
  row: DelitoUnidad,
  tipoId: string,
  metrica: DelitoMetrica,
): number | null {
  if (tipoId === DELITO_TIPO_TODOS) {
    if (metrica === 'hechos') return row.total.hechos
    if (metrica === 'victimas') return row.total.victimas
    return row.total.tasa
  }
  if (metrica === 'victimas') return null
  const tipo = row.tipos[tipoId]
  if (!tipo) return metrica === 'hechos' ? 0 : null
  return metrica === 'hechos' ? tipo.hechos : tipo.tasa
}

export function valuesById(
  year: DelitosYear,
  tipoId: string,
  metrica: DelitoMetrica,
): Record<string, number | null> {
  const out: Record<string, number | null> = {}
  for (const row of year.unidades) {
    out[row.id] = delitoMetricValue(row, tipoId, metrica)
  }
  return out
}

export function nationalHechos(year: DelitosYear, tipoId: string): number {
  if (tipoId === DELITO_TIPO_TODOS && year.totales) return year.totales.hechos
  return year.unidades.reduce((acc, row) => {
    const v = delitoMetricValue(row, tipoId, 'hechos')
    return acc + (v ?? 0)
  }, 0)
}

export function maxUnit(
  year: DelitosYear,
  tipoId: string,
  metrica: DelitoMetrica,
): { id: string; value: number } | null {
  let best: { id: string; value: number } | null = null
  for (const row of year.unidades) {
    const value = delitoMetricValue(row, tipoId, metrica)
    if (value == null || !Number.isFinite(value)) continue
    if (!best || value > best.value) best = { id: row.id, value }
  }
  return best
}

export function victimasDisponibles(tipoId: string): boolean {
  return tipoId === DELITO_TIPO_TODOS
}
