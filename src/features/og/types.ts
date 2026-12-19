/** Resolved OG tile ready for markup (null tiles are skipped). */

export type OgChangeTone = 'up' | 'down' | 'flat'

export interface OgSparkPoint {
  date: string
  value: number
}

export interface OgBarItem {
  label: string
  value: number
  /** Optional formatted note (e.g. "+12,3%"). */
  note?: string
  /** Highlight bar (e.g. oficial / benchmark). */
  highlight?: boolean
  /** Tied for first place (drawn in a distinct color). */
  tied?: boolean
}

export interface OgDumbbellItem {
  label: string
  left: number
  right: number
  note?: string
}

interface OgTileBase {
  label: string
  source?: string
}

export interface OgKpiTile extends OgTileBase {
  kind: 'kpi'
  valueText: string
  unit?: string
  changeText?: string
  changeTone?: OgChangeTone
  /** Absolute change next to percent (e.g. pb for riesgo país). */
  changeAbsText?: string
  /** Short context line under the value (wraps up to two lines). */
  caption?: string
}

export interface OgSparklineTile extends OgTileBase {
  kind: 'sparkline'
  valueText: string
  unit?: string
  changeText?: string
  changeTone?: OgChangeTone
  changeAbsText?: string
  points: OgSparkPoint[]
  stroke?: string
}

export interface OgBarsTile extends OgTileBase {
  kind: 'bars'
  items: OgBarItem[]
  /** Axis unit hint shown in the header. */
  unit?: string
}

export interface OgDumbbellTile extends OgTileBase {
  kind: 'dumbbell'
  items: OgDumbbellItem[]
  leftName: string
  rightName: string
}

export type OgTile = OgKpiTile | OgSparklineTile | OgBarsTile | OgDumbbellTile

/** Declarative tile request in route specs. */
export type OgMetricId =
  | 'dolar-oficial'
  | 'dolar-blue'
  | 'dolar-mep'
  | 'dolar-ccl'
  | 'dolar-vs-oficial'
  | 'riesgo-pais'
  | 'inflacion-mensual'
  | 'inflacion-yoy'
  | 'reservas'
  | 'emae-yoy'
  | 'emae-nivel'
  | 'plazo-fijo-best'
  | 'billetera-best'
  | 'money-market-best'
  | 'letras-best-tem'
  | 'letras-median-tem'
  | 'letras-tem-bars'
  | 'al30d'
  | 'gd30d'
  | 'bono-cer-top'
  | 'ons-top'
  | 'cedear-top'
  | 'badlar'
  | 'tamar'
  | 'uva'
  | 'base-monetaria'
  | 'diputados-total'
  | 'senadores-total'
  | 'bloques-diputados'
  | 'bloques-senadores'
  | 'fiscal-primario'
  | 'desempleo'
  | 'pobreza'
  | 'poblacion'
  | 'provincias-top'
  | 'delitos-total'
  | 'datasets-count'
  | 'elecciones-ganador'
  | 'elecciones-candidato-1'
  | 'elecciones-candidato-2'
  | 'elecciones-candidato-3'

export type OgTileSpec =
  | { kind: 'kpi'; metric: OgMetricId }
  | { kind: 'sparkline'; metric: OgMetricId; points?: number }
  | { kind: 'bars'; metric: OgMetricId }
  | { kind: 'dumbbell'; metric: OgMetricId }

export interface OgPageMeta {
  title: string
  section: string
  description: string
}

export interface OgRenderOptions {
  siteUrl: string
  accent: string
  buildDateLabel: string
}
