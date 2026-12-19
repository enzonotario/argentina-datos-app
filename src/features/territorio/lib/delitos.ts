import type {
  DelitoCountRate,
  DelitoMetrica,
  DelitoSerie,
  DelitoSeriePoint,
  DelitoTipo,
  DelitoTotal,
  DelitoUnidad,
  DelitosYear,
} from '@/types/seguridad'
import { DELITO_TIPO_TODOS } from '@/types/seguridad'

export interface DelitoTipoCount {
  hechos: number
  victimas?: number
  tasa: number | null
}

export interface DelitoUnidadSnapshot {
  id: string
  total: DelitoTotal
  tipos: Record<string, DelitoTipoCount>
}

export interface DelitoTipoRankingRow {
  id: string
  nombre: string
  value: number
}

function tipoMetricValue(
  tipo: DelitoTipoCount | DelitoCountRate | undefined,
  metrica: DelitoMetrica,
): number | null {
  if (!tipo) return metrica === 'tasa' ? null : 0
  if (metrica === 'hechos') return tipo.hechos
  if (metrica === 'victimas') return tipo.victimas ?? null
  return tipo.tasa
}

export function delitoMetricValue(
  row: DelitoUnidad | DelitoUnidadSnapshot,
  tipoId: string,
  metrica: DelitoMetrica,
): number | null {
  if (tipoId === DELITO_TIPO_TODOS) {
    if (metrica === 'hechos') return row.total.hechos
    if (metrica === 'victimas') return row.total.victimas
    return row.total.tasa
  }
  return tipoMetricValue(row.tipos[tipoId], metrica)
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

export function ratioChange(
  current: number | null | undefined,
  previous: number | null | undefined,
): number | undefined {
  if (
    current == null ||
    previous == null ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous) ||
    previous === 0
  ) {
    return undefined
  }
  return (current - previous) / previous
}

/** Signed ratio as an es-AR percentage with one decimal: "+8,8 %". */
export function formatRatioChange(ratio: number): string {
  if (!Number.isFinite(ratio)) return '—'
  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  }).format(ratio * 100)
  return `${formatted} %`
}

export function findUnidad(
  year: DelitosYear | undefined,
  id: string,
): DelitoUnidad | undefined {
  return year?.unidades.find((row) => row.id === id)
}

export function seriePointForYear(
  serie: DelitoSerie | undefined,
  anio: number,
): DelitoSeriePoint | undefined {
  return serie?.serie.find((point) => point.anio === anio)
}

export function snapshotFromUnidad(row: DelitoUnidad): DelitoUnidadSnapshot {
  return { id: row.id, total: row.total, tipos: row.tipos }
}

export function snapshotFromSeriePoint(
  id: string,
  point: DelitoSeriePoint,
): DelitoUnidadSnapshot {
  return { id, total: point.total, tipos: point.tipos }
}

/** Parent catalog ids whose children (`id_n`) are also present. */
export function parentTipoIds(tipoIds: Iterable<string>): Set<string> {
  const ids = [...tipoIds]
  const parents = new Set<string>()
  for (const id of ids) {
    const prefix = `${id}_`
    if (ids.some((other) => other.startsWith(prefix))) parents.add(id)
  }
  return parents
}

export function rankingTipos(
  tipos: Record<string, DelitoTipoCount>,
  catalog: DelitoTipo[] | undefined,
  metrica: 'hechos' | 'victimas',
  limit = 10,
): DelitoTipoRankingRow[] {
  const names = new Map((catalog ?? []).map((tipo) => [tipo.id, tipo.nombre]))
  const parents = parentTipoIds(Object.keys(tipos))
  const rows: DelitoTipoRankingRow[] = []
  for (const [id, count] of Object.entries(tipos)) {
    if (parents.has(id)) continue
    const value = metrica === 'hechos' ? count.hechos : (count.victimas ?? null)
    if (value == null || !Number.isFinite(value) || value <= 0) continue
    rows.push({
      id,
      nombre: names.get(id) ?? id,
      value,
    })
  }
  rows.sort((a, b) => b.value - a.value || a.nombre.localeCompare(b.nombre, 'es'))
  return rows.slice(0, limit)
}

export function serieMetricPoints(
  serie: DelitoSerie | undefined,
  tipoId: string,
  metrica: DelitoMetrica,
): { date: string; value: number }[] {
  if (!serie) return []
  const out: { date: string; value: number }[] = []
  for (const point of serie.serie) {
    const value = delitoMetricValue(
      snapshotFromSeriePoint(serie.id, point),
      tipoId,
      metrica,
    )
    if (value == null || !Number.isFinite(value)) continue
    out.push({ date: `${point.anio}-01-01`, value })
  }
  return out
}

export function truncateLabel(label: string, max = 28): string {
  if (label.length <= max) return label
  return `${label.slice(0, Math.max(1, max - 1)).trimEnd()}…`
}
