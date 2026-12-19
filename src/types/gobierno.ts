/** Gobierno domain types (Congress + fiscal proxy). */

export interface Periodo {
  inicio: string
  fin: string | null
}

export interface Diputado {
  id: string
  nombre: string
  apellido: string
  bloque?: string | null
  provincia?: string | null
  foto?: string | null
  banca?: number | null
  ceseFecha?: string | null
  periodoMandato?: Periodo | null
  periodoBloque?: Periodo | null
}

export interface Senador {
  id: string
  nombre: string
  bloque?: string | null
  provincia?: string | null
  partido?: string | null
  foto?: string | null
  periodoLegal?: Periodo | null
  periodoReal?: Periodo | null
}

export interface SenadoBloque {
  id: string
  nombre: string
  presidente: string
  integrantes: number
  senadores: { id: string; nombre: string }[]
  fuente?: string
}

export interface BloqueCount {
  nombre: string
  cantidad: number
}

export interface DiputadoVoto {
  diputado: string
  tipoVoto: string
  imagen?: string | null
}

export interface SenadoVoto {
  nombre: string
  voto: string
  banca?: string | null
}

export type Camara = 'diputados' | 'senado'

export interface ActaVotacion {
  id: string
  camara: Camara
  titulo: string
  resultado: string
  fecha: string
  afirmativos: number
  negativos: number
  abstenciones: number
  ausentes: number
  votos: Array<{ nombre: string; voto: string }>
}

export interface Presidente {
  nombre: string
  inicio: string
  fin: string | null
  partido: string
  vicepresidente: string
  imagen?: string
  periodoPresidencial?: string
  partidoImagen?: string
}

export interface ConfianzaGobiernoPunto {
  fecha: string
  valor: number
  variacion: number
}

export interface EventoPresidencial {
  fecha: string
  tipo: string
  evento: string
}

export interface SerieFiscalMeta {
  id: string
  title: string
  description?: string
  units?: string
  frequency?: string
  source?: string
  datasetTitle?: string
  startDate?: string
  endDate?: string
}

export interface SerieFiscal {
  id: string
  name: string
  points: Array<{ date: string; value: number }>
  meta: SerieFiscalMeta
}

export interface ResultadoFiscal {
  primario: SerieFiscal
  financiero: SerieFiscal
  intereses?: SerieFiscal
  label: string
}

/** Single row in the IMIG ingresos/gastos flow (trailing 12m). */
export interface FiscalFlowRow {
  id: string
  label: string
  kind: 'ingreso' | 'gasto'
  /** Sum of monthly IMIG values in the window (millones de pesos). */
  arsMillones: number
  /** Window sum converted with monthly CCL averages (USD corrientes, miles de millones). */
  usdBillions: number
  /** Row ARS 12m / GDP ARS 4Q × 100. */
  pctPbi: number
  seriesIds: string[]
}

export interface FiscalFlowMetric {
  arsMillones: number
  usdBillions: number
  pctPbi: number
}

export interface FiscalFlowTotals {
  ingresos: FiscalFlowMetric
  gastos: FiscalFlowMetric
  resultadoFinanciero: FiscalFlowMetric
  gastoPrimario: FiscalFlowMetric
  superavitPrimario: FiscalFlowMetric
  interesesNetos: FiscalFlowMetric
}

export interface FiscalFlowSnapshot {
  endYm: string
  startYm: string
  months: string[]
  windowLabel: string
  ingresos: FiscalFlowRow[]
  gastos: FiscalFlowRow[]
  totals: FiscalFlowTotals
  gdp: {
    seriesId: string
    quarters: string[]
    arsMillones: number
  }
  sanityCheck: {
    ingresosMinusGastosArsM: number
    resultadoFinancieroArsM: number
    diffArsM: number
    ok: boolean
  }
  availableEnds: string[]
  updatedAt: string
  unitsNote: string
}
