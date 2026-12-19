/**
 * Typed registry of every dataset the dashboard consumes via existing services.
 * Fetchers normalize rows to `{ fecha, ...values }` for the explorer UI.
 */
import {
  AHORRO_ENDPOINTS,
  fetchCuentasRemuneradasArs,
  fetchCuentasRemuneradasUsd,
  fetchFciComparatasas,
  fetchHipotecariosUva,
  fetchPlazoFijo,
  fetchRendimientos,
  rateToPercent,
  toCuentaRemuneradaArsRows,
  toHipotecarioUvaRows,
  toPlazoFijoRows,
} from '@/services/ahorro'
import {
  COMPARADOLAR_ENDPOINTS,
  fetchComparaDolarProviders,
  providerLabel,
  spreadPct,
} from '@/services/comparadolar'
import {
  BCRA_MONETARIA_VARS,
  fetchArgBonds,
  fetchArgCedears,
  fetchArgCorp,
  fetchArgStocks,
  fetchBcraMonetariaRecent,
  fetchBonosCer,
  fetchDolarActual,
  fetchDolarCasa,
  fetchDolares,
  fetchDolaresActual,
  fetchEmae,
  fetchInflacionInteranual,
  fetchInflacionMensual,
  fetchLetras,
  fetchReservas,
  fetchRiesgoPais,
  fetchRiesgoPaisActual,
  filterBonosUsdMep,
  filterCedears,
  filterOns,
  mergeDolarHistoryWithLive,
  mergeDolaresHistoryWithLive,
  toLetraRows,
  ECONOMIA_ENDPOINTS,
} from '@/services/economia'
import {
  fetchDiputados,
  fetchDiputadosActas,
  fetchEventosPresidenciales,
  fetchPresidentes,
  fetchResultadoFiscal,
  fetchSenadoActas,
  fetchSenadoBloques,
  fetchSenadores,
  FISCAL_SERIES,
  GOBIERNO_SOURCES,
} from '@/services/gobierno'
import {
  fetchFiscalFlow,
  IMIG_SERIES,
  PIB_NOMINAL_SERIES_ID,
} from '@/services/ingresos-gastos'
import {
  fetchActividad,
  fetchDesempleo,
  fetchEmpleo,
  fetchIpc,
  fetchLineaIndigencia,
  fetchLineaPobreza,
  fetchPoblacion,
  fetchPobrezaHogares,
  fetchPobrezaPersonas,
  fetchRipte,
  fetchSalarioReal,
  fetchSalarios,
  numericPoints,
  SOCIEDAD_SERIES,
} from '@/services/sociedad'
import {
  fetchProvincias,
  fetchProvinciasConPoblacion,
  provinciaSeriesApiUrl,
  PROVINCIA_POBLACION_SERIES,
} from '@/services/territorio'
import {
  EJECUCION_ENDPOINTS,
  fetchCer,
  fetchEjecucionAnio,
  fetchEjecucionIndex,
} from '@/services/ejecucion-provincial'
import {
  PRESUPUESTO_ENDPOINTS,
  fetchPresupuestoEjecucion,
  fetchPresupuestoFinalidad,
  fetchPresupuestoProvinciasAnio,
  fetchPresupuestoProvinciasIndex,
} from '@/services/presupuesto'
import { API_BASE_URL, GEOREF_API_URL, SERIES_API_URL, seriesGet } from '@/services/api'
import type { DolarCasa } from '@/types/economia'
import type { SeriesBundle } from '@/types/sociedad'

export type DatasetCategory =
  | 'Economía'
  | 'Mercados'
  | 'Gobierno'
  | 'Sociedad'
  | 'Territorio'

/** Normalized explorer row — always has `fecha`, plus series/table columns. */
export type DatasetRow = {
  fecha: string
  [key: string]: string | number | boolean | null | undefined
}

export type DatasetAgency =
  | 'ArgentinaDatos'
  | 'DolarApi'
  | 'Data912'
  | 'BCRA'
  | 'datos.gob.ar'
  | 'Georef'
  | 'ComparaDólar'

export interface DatasetDefinition {
  id: string
  name: string
  category: DatasetCategory
  description: string
  agency: DatasetAgency
  /** Free-text note about the original producer / scrape origin. */
  originalSource: string
  endpointUrl: string
  frequency: string
  unit: string
  coverage: string
  docsUrl: string
  /** When true, detail page renders a TimeSeriesChart from numeric columns. */
  chartable: boolean
  /** Numeric keys (besides fecha) preferred for the chart; defaults to `valor`. */
  chartKeys?: string[]
  /** Extra source badges (e.g. ArgentinaDatos history + DolarApi live). */
  sources?: Array<{ name: string; url?: string }>
  fetcher: () => Promise<DatasetRow[]>
}

const DOCS = {
  argentinaDatos: 'https://argentinadatos.com/docs/',
  seriesApi: 'https://datosgobar.github.io/series-tiempo-ar-api/',
  bcra: 'https://www.bcra.gob.ar/BCRAyVos/catalogo-de-APIs-Banco-Central.asp',
  georef: 'https://datosgobar.github.io/georef-ar-api/',
  indec: 'https://www.indec.gob.ar/',
  dolarApi: 'https://dolarapi.com/docs/',
  data912: 'https://data912.com/',
  comparaDolar: 'https://comparadolar.ar/docs/',
} as const

function seriesUrl(id: string): string {
  return `${SERIES_API_URL}?ids=${encodeURIComponent(id)}&sort=desc`
}

function fromFechaValor(
  rows: Array<{ fecha: string; valor: number }>,
): DatasetRow[] {
  return rows.map((r) => ({ fecha: r.fecha, valor: r.valor }))
}

function fromSeriePoints(
  points: Array<{ date: string; value: number | null }>,
): DatasetRow[] {
  return points
    .filter((p): p is { date: string; value: number } => p.value != null)
    .map((p) => ({ fecha: p.date, valor: p.value }))
}

function fromSociedadBundle(bundle: SeriesBundle): DatasetRow[] {
  return numericPoints(bundle.points).map((p) => ({
    fecha: p.date,
    valor: p.value,
  }))
}

function currentYear(): number {
  return new Date().getFullYear()
}

const DOLAR_CASAS: Array<{
  id: string
  casa: DolarCasa
  name: string
  description: string
}> = [
  {
    id: 'dolar-oficial',
    casa: 'oficial',
    name: 'Dólar oficial',
    description: 'Cotización histórica del dólar oficial (compra / venta)',
  },
  {
    id: 'dolar-blue',
    casa: 'blue',
    name: 'Dólar blue',
    description: 'Cotización histórica del dólar blue (compra / venta)',
  },
  {
    id: 'dolar-mep',
    casa: 'bolsa',
    name: 'Dólar MEP',
    description: 'Cotización histórica del dólar bolsa / MEP (compra / venta)',
  },
  {
    id: 'dolar-ccl',
    casa: 'contadoconliqui',
    name: 'Dólar CCL',
    description: 'Cotización histórica del dólar contado con liquidación',
  },
  {
    id: 'dolar-mayorista',
    casa: 'mayorista',
    name: 'Dólar mayorista',
    description: 'Cotización histórica del dólar mayorista',
  },
  {
    id: 'dolar-tarjeta',
    casa: 'tarjeta',
    name: 'Dólar tarjeta',
    description: 'Cotización histórica del dólar tarjeta',
  },
  {
    id: 'dolar-cripto',
    casa: 'cripto',
    name: 'Dólar cripto',
    description: 'Cotización histórica del dólar cripto',
  },
]

function dolarCasaDataset(meta: (typeof DOLAR_CASAS)[number]): DatasetDefinition {
  return {
    id: meta.id,
    name: meta.name,
    category: 'Economía',
    description: meta.description,
    agency: 'ArgentinaDatos',
    originalSource: 'Histórico ArgentinaDatos; punto live DolarApi',
    endpointUrl: ECONOMIA_ENDPOINTS.dolarCasa(meta.casa),
    frequency: 'Diaria / intradía',
    unit: 'ARS/USD',
    coverage: 'Histórico por casa + live',
    docsUrl: DOCS.argentinaDatos,
    chartable: true,
    chartKeys: ['venta', 'compra'],
    sources: [
      { name: 'ArgentinaDatos', url: ECONOMIA_ENDPOINTS.dolarCasa(meta.casa) },
      { name: 'DolarApi', url: ECONOMIA_ENDPOINTS.dolaresActual },
    ],
    fetcher: async () => {
      const history = await fetchDolarCasa(meta.casa)
      let rows = history
      try {
        const live = await fetchDolarActual(meta.casa)
        rows = mergeDolarHistoryWithLive(history, live)
      } catch {
        // history alone
      }
      return rows.map((r) => ({
        fecha: r.fecha,
        casa: r.casa,
        compra: r.compra,
        venta: r.venta,
        ...(r.live
          ? { live: true, fechaActualizacion: r.fechaActualizacion ?? null }
          : {}),
      }))
    },
  }
}

/** Full catalog — every endpoint already wired through src/services/*. */
export const DATASETS: DatasetDefinition[] = [
  // ── Economía ──────────────────────────────────────────────────────────
  {
    id: 'inflacion-mensual',
    name: 'Inflación mensual',
    category: 'Economía',
    description: 'Variación mensual del IPC nacional (%)',
    agency: 'ArgentinaDatos',
    originalSource: 'INDEC IPC',
    endpointUrl: ECONOMIA_ENDPOINTS.inflacion,
    frequency: 'Mensual',
    unit: '%',
    coverage: 'Serie nacional',
    docsUrl: DOCS.argentinaDatos,
    chartable: true,
    fetcher: async () => fromFechaValor(await fetchInflacionMensual()),
  },
  {
    id: 'inflacion-interanual',
    name: 'Inflación interanual',
    category: 'Economía',
    description: 'Variación interanual (YoY) del IPC nacional (%)',
    agency: 'ArgentinaDatos',
    originalSource: 'INDEC IPC',
    endpointUrl: ECONOMIA_ENDPOINTS.inflacionInteranual,
    frequency: 'Mensual',
    unit: '%',
    coverage: 'Serie nacional',
    docsUrl: DOCS.argentinaDatos,
    chartable: true,
    fetcher: async () => fromFechaValor(await fetchInflacionInteranual()),
  },
  {
    id: 'dolares',
    name: 'Dólares (todas las casas)',
    category: 'Economía',
    description: 'Historial multipunto de cotizaciones USD por casa',
    agency: 'ArgentinaDatos',
    originalSource: 'Histórico ArgentinaDatos; punto live DolarApi',
    endpointUrl: ECONOMIA_ENDPOINTS.dolares,
    frequency: 'Diaria / intradía',
    unit: 'ARS/USD',
    coverage: 'Todas las casas publicadas + live',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    sources: [
      { name: 'ArgentinaDatos', url: ECONOMIA_ENDPOINTS.dolares },
      { name: 'DolarApi', url: ECONOMIA_ENDPOINTS.dolaresActual },
    ],
    fetcher: async () => {
      const history = await fetchDolares()
      let rows = history
      try {
        const live = await fetchDolaresActual()
        rows = mergeDolaresHistoryWithLive(history, live)
      } catch {
        // history alone
      }
      return rows.map((r) => ({
        fecha: r.fecha,
        casa: r.casa,
        compra: r.compra,
        venta: r.venta,
        ...(r.live
          ? { live: true, fechaActualizacion: r.fechaActualizacion ?? null }
          : {}),
      }))
    },
  },
  ...DOLAR_CASAS.map(dolarCasaDataset),
  {
    id: 'dolares-actual',
    name: 'Dólares — cotización actual',
    category: 'Economía',
    description: 'Última cotización USD por casa (compra/venta), actualizada intradía',
    agency: 'DolarApi',
    originalSource: 'Cotizaciones multiproveedor publicadas por DolarApi',
    endpointUrl: 'https://dolarapi.com/v1/dolares',
    frequency: 'Intradiaria',
    unit: 'ARS/USD',
    coverage: 'Último valor por casa',
    docsUrl: DOCS.dolarApi,
    chartable: false,
    fetcher: async () => {
      const rows = await fetchDolaresActual()
      return rows.map((r) => ({
        fecha: r.fechaActualizacion,
        casa: r.casa,
        nombre: r.nombre,
        compra: r.compra,
        venta: r.venta,
      }))
    },
  },
  {
    id: 'riesgo-pais',
    name: 'Riesgo país',
    category: 'Economía',
    description: 'Índice de riesgo país (histórico, puntos básicos)',
    agency: 'ArgentinaDatos',
    originalSource: 'Emerging Markets Bond Index / agregación ArgentinaDatos',
    endpointUrl: ECONOMIA_ENDPOINTS.riesgoPais,
    frequency: 'Diaria (hábil)',
    unit: 'bps',
    coverage: 'Serie diaria',
    docsUrl: DOCS.argentinaDatos,
    chartable: true,
    fetcher: async () => fromFechaValor(await fetchRiesgoPais()),
  },
  {
    id: 'riesgo-pais-actual',
    name: 'Riesgo país (actual)',
    category: 'Economía',
    description: 'Última lectura intradía de riesgo país',
    agency: 'ArgentinaDatos',
    originalSource: 'Emerging Markets Bond Index / agregación ArgentinaDatos',
    endpointUrl: ECONOMIA_ENDPOINTS.riesgoPaisActual,
    frequency: 'Intradía',
    unit: 'bps',
    coverage: 'Snapshot vivo',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const r = await fetchRiesgoPaisActual()
      return [
        {
          fecha: r.fecha,
          valor: r.valor,
          variacionPorcentual: r.variacionPorcentual,
          fechaActualizacion: r.fechaActualizacion,
        },
      ]
    },
  },
  {
    id: 'reservas',
    name: 'Reservas internacionales',
    category: 'Economía',
    description: 'Reservas internacionales del BCRA (valores en millones de USD)',
    agency: 'BCRA',
    originalSource: 'BCRA Estadísticas Monetarias v4 — variable 1',
    endpointUrl: ECONOMIA_ENDPOINTS.reservas,
    frequency: 'Diaria',
    unit: 'millones USD',
    coverage: 'Serie diaria BCRA',
    docsUrl: DOCS.bcra,
    chartable: true,
    fetcher: async () => fromFechaValor(await fetchReservas()),
  },
  {
    id: 'emae',
    name: 'EMAE',
    category: 'Economía',
    description: 'Estimador Mensual de Actividad Económica (desestacionalizado)',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC EMAE (Series API)',
    endpointUrl: ECONOMIA_ENDPOINTS.emae,
    frequency: 'Mensual',
    unit: 'Índice 2004=100',
    coverage: 'Serie nacional',
    docsUrl: DOCS.seriesApi,
    chartable: true,
    fetcher: async () => fromSeriePoints(await fetchEmae()),
  },

  // ── Mercados ──────────────────────────────────────────────────────────
  {
    id: 'bonos-cer',
    name: 'Bonos CER',
    category: 'Mercados',
    description: 'Cotizaciones y TIR de bonos ajustados por CER',
    agency: 'ArgentinaDatos',
    originalSource: 'Mercado local / agregación ArgentinaDatos',
    endpointUrl: ECONOMIA_ENDPOINTS.bonosCer,
    frequency: 'Intradía / diaria',
    unit: 'ARS / %',
    coverage: 'Universo CER publicado',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const res = await fetchBonosCer()
      return res.bonos.map((b) => ({
        fecha: res.fechaActualizacion,
        ticker: b.ticker,
        precioArs: b.precioArs,
        tirPorcentaje: b.tirPorcentaje,
        fechaVencimiento: b.fechaVencimiento,
        volumen: b.volumen,
      }))
    },
  },

  // ── Gobierno ──────────────────────────────────────────────────────────
  {
    id: 'diputados',
    name: 'Diputados',
    category: 'Gobierno',
    description: 'Nómina de diputados nacionales (mandatos y bloques)',
    agency: 'ArgentinaDatos',
    originalSource: 'HCDN',
    endpointUrl: GOBIERNO_SOURCES.diputados.url,
    frequency: 'Por sesión / mandato',
    unit: 'personas',
    coverage: 'Nómina completa (activos e históricos)',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const rows = await fetchDiputados()
      return rows.map((d) => ({
        fecha: d.periodoMandato?.inicio ?? d.ceseFecha ?? '',
        id: d.id,
        nombre: d.nombre,
        apellido: d.apellido,
        bloque: d.bloque ?? '',
        provincia: d.provincia ?? '',
        ceseFecha: d.ceseFecha ?? '',
        mandatoFin: d.periodoMandato?.fin ?? '',
      }))
    },
  },
  {
    id: 'senadores',
    name: 'Senadores',
    category: 'Gobierno',
    description: 'Nómina de senadores nacionales',
    agency: 'ArgentinaDatos',
    originalSource: 'Senado de la Nación',
    endpointUrl: 'https://api.argentinadatos.com/v1/senado/senadores',
    frequency: 'Por mandato',
    unit: 'personas',
    coverage: 'Nómina completa (activos e históricos)',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const rows = await fetchSenadores()
      return rows.map((s) => ({
        fecha: s.periodoLegal?.inicio ?? s.periodoReal?.inicio ?? '',
        id: s.id,
        nombre: s.nombre,
        bloque: s.bloque ?? '',
        provincia: s.provincia ?? '',
        partido: s.partido ?? '',
        mandatoFin: s.periodoLegal?.fin ?? s.periodoReal?.fin ?? '',
      }))
    },
  },
  {
    id: 'senado-bloques',
    name: 'Bloques del Senado',
    category: 'Gobierno',
    description: 'Composición oficial de bloques senatoriales',
    agency: 'ArgentinaDatos',
    originalSource: 'Senado de la Nación',
    endpointUrl: GOBIERNO_SOURCES.senado.url,
    frequency: 'Por cambios de composición',
    unit: 'bloques',
    coverage: 'Bloques vigentes',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const rows = await fetchSenadoBloques()
      const today = new Date().toISOString().slice(0, 10)
      return rows.map((b) => ({
        fecha: today,
        id: b.id,
        nombre: b.nombre,
        presidente: b.presidente,
        integrantes: b.integrantes,
      }))
    },
  },
  {
    id: 'diputados-actas',
    name: 'Actas Diputados',
    category: 'Gobierno',
    description: `Votaciones de la Cámara de Diputados (${currentYear()})`,
    agency: 'ArgentinaDatos',
    originalSource: 'HCDN',
    endpointUrl: `${GOBIERNO_SOURCES.votacionesDiputados.url}/${currentYear()}`,
    frequency: 'Por sesión',
    unit: 'votos',
    coverage: `Año ${currentYear()} (endpoint acotado por año)`,
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const rows = await fetchDiputadosActas(currentYear())
      return rows.map((a) => ({
        fecha: a.fecha,
        id: a.id,
        titulo: a.titulo,
        resultado: a.resultado,
        afirmativos: a.afirmativos,
        negativos: a.negativos,
        abstenciones: a.abstenciones,
        ausentes: a.ausentes,
      }))
    },
  },
  {
    id: 'senado-actas',
    name: 'Actas Senado',
    category: 'Gobierno',
    description: `Votaciones del Senado (${currentYear()})`,
    agency: 'ArgentinaDatos',
    originalSource: 'Senado de la Nación',
    endpointUrl: `${GOBIERNO_SOURCES.votacionesSenado.url}/${currentYear()}`,
    frequency: 'Por sesión',
    unit: 'votos',
    coverage: `Año ${currentYear()} (endpoint acotado por año)`,
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const rows = await fetchSenadoActas(currentYear())
      return rows.map((a) => ({
        fecha: a.fecha,
        id: a.id,
        titulo: a.titulo,
        resultado: a.resultado,
        afirmativos: a.afirmativos,
        negativos: a.negativos,
        abstenciones: a.abstenciones,
        ausentes: a.ausentes,
      }))
    },
  },
  {
    id: 'resultado-fiscal-primario',
    name: 'Resultado fiscal primario',
    category: 'Gobierno',
    description: 'Resultado primario del Sector Público Nacional No Financiero (IMIG)',
    agency: 'datos.gob.ar',
    originalSource: 'Secretaría de Hacienda — IMIG',
    endpointUrl: seriesUrl(FISCAL_SERIES.primario),
    frequency: 'Mensual',
    unit: 'M ARS',
    coverage: 'SPN no financiero (base caja)',
    docsUrl: DOCS.seriesApi,
    chartable: true,
    fetcher: async () => {
      const fiscal = await fetchResultadoFiscal()
      return fromSeriePoints(fiscal.primario.points)
    },
  },
  {
    id: 'resultado-fiscal-financiero',
    name: 'Resultado fiscal financiero',
    category: 'Gobierno',
    description: 'Resultado financiero del Sector Público Nacional No Financiero (IMIG)',
    agency: 'datos.gob.ar',
    originalSource: 'Secretaría de Hacienda — IMIG',
    endpointUrl: seriesUrl(FISCAL_SERIES.financiero),
    frequency: 'Mensual',
    unit: 'M ARS',
    coverage: 'SPN no financiero (base caja)',
    docsUrl: DOCS.seriesApi,
    chartable: true,
    fetcher: async () => {
      const fiscal = await fetchResultadoFiscal()
      return fromSeriePoints(fiscal.financiero.points)
    },
  },
  {
    id: 'resultado-fiscal-intereses',
    name: 'Intereses netos (IMIG)',
    category: 'Gobierno',
    description: 'Intereses netos del Sector Público Nacional No Financiero',
    agency: 'datos.gob.ar',
    originalSource: 'Secretaría de Hacienda — IMIG',
    endpointUrl: seriesUrl(FISCAL_SERIES.intereses),
    frequency: 'Mensual',
    unit: 'M ARS',
    coverage: 'SPN no financiero (base caja)',
    docsUrl: DOCS.seriesApi,
    chartable: true,
    fetcher: async () => {
      const fiscal = await fetchResultadoFiscal()
      return fromSeriePoints(fiscal.intereses?.points ?? [])
    },
  },
  {
    id: 'imig-ingresos-aportes',
    name: 'IMIG · Aportes y contribuciones',
    category: 'Gobierno',
    description: 'Aportes y contribuciones a la seguridad social (IMIG mensual)',
    agency: 'datos.gob.ar',
    originalSource: 'Secretaría de Hacienda — IMIG',
    endpointUrl: seriesUrl(IMIG_SERIES.aportes),
    frequency: 'Mensual',
    unit: 'M ARS',
    coverage: 'SPN no financiero (base caja)',
    docsUrl: DOCS.seriesApi,
    chartable: true,
    fetcher: async () => {
      const { series } = await seriesGet([IMIG_SERIES.aportes], { sort: 'asc' })
      return fromSeriePoints(series[0] ?? [])
    },
  },
  {
    id: 'imig-ingresos-iva',
    name: 'IMIG · IVA neto de reintegros',
    category: 'Gobierno',
    description: 'IVA neto de reintegros (IMIG mensual)',
    agency: 'datos.gob.ar',
    originalSource: 'Secretaría de Hacienda — IMIG',
    endpointUrl: seriesUrl(IMIG_SERIES.iva),
    frequency: 'Mensual',
    unit: 'M ARS',
    coverage: 'SPN no financiero (base caja)',
    docsUrl: DOCS.seriesApi,
    chartable: true,
    fetcher: async () => {
      const { series } = await seriesGet([IMIG_SERIES.iva], { sort: 'asc' })
      return fromSeriePoints(series[0] ?? [])
    },
  },
  {
    id: 'imig-gastos-jubilaciones',
    name: 'IMIG · Jubilaciones y pensiones contributivas',
    category: 'Gobierno',
    description: 'Jubilaciones y pensiones contributivas (IMIG mensual)',
    agency: 'datos.gob.ar',
    originalSource: 'Secretaría de Hacienda — IMIG',
    endpointUrl: seriesUrl(IMIG_SERIES.jubilaciones),
    frequency: 'Mensual',
    unit: 'M ARS',
    coverage: 'SPN no financiero (base caja)',
    docsUrl: DOCS.seriesApi,
    chartable: true,
    fetcher: async () => {
      const { series } = await seriesGet([IMIG_SERIES.jubilaciones], { sort: 'asc' })
      return fromSeriePoints(series[0] ?? [])
    },
  },
  {
    id: 'pib-nominal-trimestral',
    name: 'PIB nominal (precios corrientes)',
    category: 'Gobierno',
    description:
      'Producto interno bruto a precios corrientes (trimestral) — usado para % PBI del flujo fiscal',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC / SSPM — Cuentas nacionales',
    endpointUrl: seriesUrl(PIB_NOMINAL_SERIES_ID),
    frequency: 'Trimestral',
    unit: 'M ARS',
    coverage: 'Nacional',
    docsUrl: DOCS.seriesApi,
    chartable: true,
    fetcher: async () => {
      const { series } = await seriesGet([PIB_NOMINAL_SERIES_ID], { sort: 'asc' })
      return fromSeriePoints(series[0] ?? [])
    },
  },
  {
    id: 'imig-flujo-12m',
    name: 'IMIG · Flujo ingresos/gastos (12m USDb)',
    category: 'Gobierno',
    description:
      'Snapshot trailing 12m del flujo fiscal en USDb vía CCL y % PBI',
    agency: 'datos.gob.ar',
    originalSource: 'Secretaría de Hacienda — IMIG + CCL ArgentinaDatos + PIB INDEC',
    endpointUrl: seriesUrl(IMIG_SERIES.resultadoFinanciero),
    frequency: 'Mensual (ventana 12m)',
    unit: 'USDb / % PBI',
    coverage: 'SPN no financiero (base caja)',
    docsUrl: DOCS.seriesApi,
    chartable: false,
    sources: [
      { name: 'datos.gob.ar', url: SERIES_API_URL },
      {
        name: 'ArgentinaDatos',
        url: `${API_BASE_URL}/cotizaciones/dolares/contadoconliqui`,
      },
    ],
    fetcher: async () => {
      const snap = await fetchFiscalFlow()
      return [
        ...snap.ingresos.map((r) => ({
          fecha: snap.updatedAt,
          lado: 'ingreso',
          concepto: r.label,
          usd_billions: r.usdBillions,
          pct_pbi: r.pctPbi,
          ars_millones: r.arsMillones,
        })),
        ...snap.gastos.map((r) => ({
          fecha: snap.updatedAt,
          lado: 'gasto',
          concepto: r.label,
          usd_billions: r.usdBillions,
          pct_pbi: r.pctPbi,
          ars_millones: r.arsMillones,
        })),
      ]
    },
  },
  {
    id: 'presupuesto-ejecucion',
    name: 'Ejecución del presupuesto nacional',
    category: 'Gobierno',
    description: 'Crédito presupuestado, vigente, devengado, pagado y recursos percibidos por año',
    agency: 'ArgentinaDatos',
    originalSource: 'Ministerio de Economía – Presupuesto Abierto (DGSIAF)',
    endpointUrl: PRESUPUESTO_ENDPOINTS.ejecucion,
    frequency: 'Anual',
    unit: 'millones de pesos',
    coverage: 'Administración nacional, desde 2004',
    docsUrl: `${DOCS.argentinaDatos}operations/get-finanzas-presupuesto-ejecucion`,
    chartable: true,
    fetcher: async () => {
      const data = await fetchPresupuestoEjecucion()
      return data.serie.map((row) => ({
        fecha: `${row.anio}-12-31`,
        anio: row.anio,
        creditoPresupuestado: row.creditoPresupuestado,
        creditoVigente: row.creditoVigente,
        creditoDevengado: row.creditoDevengado,
        creditoPagado: row.creditoPagado,
        recursosPercibidos: row.recursosPercibidos,
        pib: row.pib,
        devengadoPctPib: row.devengadoPctPib,
        cerPromedioAnio: row.cerPromedioAnio,
        parcial: row.parcial,
        corte: row.corte ?? null,
      }))
    },
  },
  {
    id: 'presupuesto-finalidad',
    name: 'Gasto nacional por finalidad',
    category: 'Gobierno',
    description: 'Devengado anual por finalidad y función del presupuesto nacional',
    agency: 'ArgentinaDatos',
    originalSource: 'Ministerio de Economía – Presupuesto Abierto (DGSIAF)',
    endpointUrl: PRESUPUESTO_ENDPOINTS.finalidad,
    frequency: 'Anual',
    unit: 'millones de pesos',
    coverage: 'Administración nacional, desde 2004',
    docsUrl: `${DOCS.argentinaDatos}operations/get-finanzas-presupuesto-finalidad`,
    chartable: false,
    fetcher: async () => {
      const data = await fetchPresupuestoFinalidad()
      return data.serie.flatMap((year) =>
        year.finalidades.map((item) => ({
          fecha: `${year.anio}-12-31`,
          anio: year.anio,
          finalidadId: item.id,
          finalidad: item.nombre,
          devengado: item.devengado,
          parcial: year.parcial,
        })),
      )
    },
  },
  {
    id: 'presupuesto-provincias',
    name: 'Gasto nacional por provincia',
    category: 'Territorio',
    description:
      'Presupuestado, vigente, devengado y pagado del gasto nacional clasificado por provincia',
    agency: 'ArgentinaDatos',
    originalSource: 'Ministerio de Economía – Presupuesto Abierto (DGSIAF) / INDEC',
    endpointUrl: PRESUPUESTO_ENDPOINTS.provincias,
    frequency: 'Anual',
    unit: 'millones de pesos',
    coverage: 'Jurisdicciones provinciales, desde 2004',
    docsUrl: `${DOCS.argentinaDatos}operations/get-finanzas-presupuesto-provincias`,
    chartable: false,
    fetcher: async () => {
      const index = await fetchPresupuestoProvinciasIndex()
      const years = await Promise.all(index.anios.map((anio) => fetchPresupuestoProvinciasAnio(anio)))
      return years.flatMap((year) =>
        year.provincias.map((row) => ({
          fecha: `${year.anio}-12-31`,
          anio: year.anio,
          id: row.id,
          nombre: row.nombre,
          presupuestado: row.presupuestado,
          vigente: row.vigente,
          devengado: row.devengado,
          pagado: row.pagado,
          poblacion: row.poblacion,
          parcial: year.parcial,
        })),
      )
    },
  },
  {
    id: 'presidentes',
    name: 'Presidentes',
    category: 'Gobierno',
    description: 'Listado histórico de presidentes argentinos',
    agency: 'ArgentinaDatos',
    originalSource: 'Registro histórico agregado por ArgentinaDatos',
    endpointUrl: GOBIERNO_SOURCES.presidentes.url,
    frequency: 'Estático / rare updates',
    unit: 'mandatos',
    coverage: 'Histórico nacional',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const rows = await fetchPresidentes()
      return rows.map((p) => ({
        fecha: p.inicio,
        nombre: p.nombre,
        fin: p.fin ?? '',
        partido: p.partido,
        vicepresidente: p.vicepresidente,
      }))
    },
  },
  {
    id: 'eventos-presidenciales',
    name: 'Eventos presidenciales',
    category: 'Gobierno',
    description: 'Hitos del poder ejecutivo (asunciones, etc.)',
    agency: 'ArgentinaDatos',
    originalSource: 'Registro histórico agregado por ArgentinaDatos',
    endpointUrl: `${API_BASE_URL}/eventos/presidenciales`,
    frequency: 'Eventos puntuales',
    unit: 'eventos',
    coverage: 'Histórico seleccionado',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const rows = await fetchEventosPresidenciales()
      return rows.map((e) => ({
        fecha: e.fecha,
        tipo: e.tipo,
        evento: e.evento,
      }))
    },
  },

  // ── Sociedad ──────────────────────────────────────────────────────────
  {
    id: 'desempleo',
    name: 'Desocupación',
    category: 'Sociedad',
    description: 'Tasa de desocupación total (EPH continua)',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC EPH',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.desempleo),
    frequency: 'Trimestral',
    unit: 'fracción (0–1)',
    coverage: 'Total aglomerados EPH',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchDesempleo()),
  },
  {
    id: 'actividad-laboral',
    name: 'Tasa de actividad',
    category: 'Sociedad',
    description: 'Tasa de actividad total (EPH continua)',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC EPH',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.actividad),
    frequency: 'Trimestral',
    unit: 'fracción (0–1)',
    coverage: 'Total aglomerados EPH',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchActividad()),
  },
  {
    id: 'empleo',
    name: 'Tasa de empleo',
    category: 'Sociedad',
    description: 'Tasa de empleo total (EPH continua)',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC EPH',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.empleo),
    frequency: 'Trimestral',
    unit: 'fracción (0–1)',
    coverage: 'Total aglomerados EPH',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchEmpleo()),
  },
  {
    id: 'pobreza-personas',
    name: 'Pobreza (personas)',
    category: 'Sociedad',
    description: 'Incidencia de la pobreza en la población',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC EPH',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.pobrezaPersonas),
    frequency: 'Semestral',
    unit: 'fracción (0–1)',
    coverage: 'Total aglomerados EPH',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchPobrezaPersonas()),
  },
  {
    id: 'pobreza-hogares',
    name: 'Pobreza (hogares)',
    category: 'Sociedad',
    description: 'Incidencia de la pobreza en hogares',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC EPH',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.pobrezaHogares),
    frequency: 'Semestral',
    unit: 'fracción (0–1)',
    coverage: 'Total aglomerados EPH',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchPobrezaHogares()),
  },
  {
    id: 'linea-pobreza',
    name: 'Línea de pobreza',
    category: 'Sociedad',
    description: 'Canasta básica total por adulto equivalente',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.lineaPobreza),
    frequency: 'Mensual',
    unit: 'ARS',
    coverage: 'Adulto equivalente',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchLineaPobreza()),
  },
  {
    id: 'linea-indigencia',
    name: 'Línea de indigencia',
    category: 'Sociedad',
    description: 'Canasta básica alimentaria por adulto equivalente',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.lineaIndigencia),
    frequency: 'Mensual',
    unit: 'ARS',
    coverage: 'Adulto equivalente',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchLineaIndigencia()),
  },
  {
    id: 'poblacion-anual',
    name: 'Población (anual)',
    category: 'Sociedad',
    description: 'Estimación anual de población de Argentina',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC / SPE',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.poblacionAnual),
    frequency: 'Anual',
    unit: 'hab.',
    coverage: 'Total país',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchPoblacion('anual')),
  },
  {
    id: 'poblacion-trimestral',
    name: 'Población (trimestral)',
    category: 'Sociedad',
    description: 'Estimación trimestral de población de Argentina',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC / SPE',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.poblacionTrimestral),
    frequency: 'Trimestral',
    unit: 'hab.',
    coverage: 'Total país',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchPoblacion('trimestral')),
  },
  {
    id: 'salarios',
    name: 'Índice de salarios',
    category: 'Sociedad',
    description: 'Índice de salarios (base oct-2016)',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.salarios),
    frequency: 'Mensual',
    unit: 'índice',
    coverage: 'Serie nacional',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchSalarios()),
  },
  {
    id: 'ripte',
    name: 'RIPTE',
    category: 'Sociedad',
    description: 'Remuneración Imponible Promedio de los Trabajadores Estables',
    agency: 'datos.gob.ar',
    originalSource: 'Secretaría de Trabajo',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.ripte),
    frequency: 'Mensual',
    unit: 'ARS',
    coverage: 'Trabajadores estables',
    docsUrl: DOCS.seriesApi,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchRipte()),
  },
  {
    id: 'ipc-nivel',
    name: 'IPC nacional (nivel)',
    category: 'Sociedad',
    description: 'Índice de Precios al Consumidor (base dic-2016)',
    agency: 'datos.gob.ar',
    originalSource: 'INDEC',
    endpointUrl: seriesUrl(SOCIEDAD_SERIES.ipc),
    frequency: 'Mensual',
    unit: 'índice',
    coverage: 'Serie nacional',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchIpc()),
  },
  {
    id: 'salario-real',
    name: 'Salario real (computado)',
    category: 'Sociedad',
    description: 'Índice de salarios / IPC × 100 (solapamiento mensual)',
    agency: 'datos.gob.ar',
    originalSource: 'Computado localmente a partir de salarios + IPC',
    endpointUrl: SERIES_API_URL,
    frequency: 'Mensual',
    unit: 'índice',
    coverage: 'Meses con solapamiento salarios∩IPC',
    docsUrl: DOCS.indec,
    chartable: true,
    fetcher: async () => fromSociedadBundle(await fetchSalarioReal()),
  },

  // ── Territorio ────────────────────────────────────────────────────────
  {
    id: 'provincias',
    name: 'Provincias',
    category: 'Territorio',
    description: 'Listado de provincias con centroide (Georef)',
    agency: 'Georef',
    originalSource: 'API Georef AR',
    endpointUrl: `${GEOREF_API_URL}/provincias?campos=id,nombre,centroide&max=30`,
    frequency: 'Estático',
    unit: 'provincias',
    coverage: '24 jurisdicciones',
    docsUrl: DOCS.georef,
    chartable: false,
    fetcher: async () => {
      const rows = await fetchProvincias()
      const today = new Date().toISOString().slice(0, 10)
      return rows.map((p) => ({
        fecha: today,
        id: p.id,
        nombre: p.nombre,
        lat: p.centroide.lat,
        lon: p.centroide.lon,
      }))
    },
  },
  {
    id: 'provincias-poblacion',
    name: 'Población provincial',
    category: 'Territorio',
    description: 'Provincias Georef unidas a población provincial (Series API)',
    agency: 'Georef',
    originalSource: 'Georef + Series API (obras_07_03_*) — última obs. ~2022',
    endpointUrl: seriesUrl(Object.values(PROVINCIA_POBLACION_SERIES)[0]!),
    frequency: 'Anual (rezagado)',
    unit: 'hab.',
    coverage: '24 provincias; series provinciales',
    docsUrl: DOCS.georef,
    chartable: false,
    fetcher: async () => {
      const rows = await fetchProvinciasConPoblacion()
      return rows.map((p) => ({
        fecha: p.poblacionFecha ?? '',
        id: p.id,
        nombre: p.nombre,
        poblacion: p.poblacion,
        lat: p.centroide.lat,
        lon: p.centroide.lon,
        seriesId: p.seriesId,
        seriesUrl: p.seriesId ? provinciaSeriesApiUrl(p.seriesId) : '',
      }))
    },
  },
  {
    id: 'ejecucion-provincial',
    name: 'Ejecución presupuestaria provincial',
    category: 'Territorio',
    description:
      'Ingresos, gastos y resultados de la APNF provincial, último año cerrado',
    agency: 'ArgentinaDatos',
    originalSource: 'Secretaría de Hacienda — ejecución presupuestaria provincial (APNF)',
    endpointUrl: EJECUCION_ENDPOINTS.index,
    frequency: 'Anual (acumulado trimestral)',
    unit: 'millones de pesos',
    coverage: '24 jurisdicciones, desde 2005',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const index = await fetchEjecucionIndex()
      const last = index.anios[index.anios.length - 1]
      if (last == null) return []
      let year = await fetchEjecucionAnio(last)
      if (year.trimestre < 4) {
        const previous = index.anios[index.anios.length - 2]
        if (previous != null) year = await fetchEjecucionAnio(previous)
      }
      const fecha = `${year.anio}-12-31`
      return year.provincias.map((row) => ({
        fecha,
        id: row.id,
        nombre: row.nombre,
        poblacion: row.poblacion,
        ingresosTotales: row.ingresosTotales,
        gastosTotales: row.gastosTotales,
        resultadoFinanciero: row.resultadoFinanciero,
        resultadoPrimario: row.resultadoPrimario,
        resultadoEconomico: row.resultadoEconomico,
      }))
    },
  },
  {
    id: 'cer-argentinadatos',
    name: 'CER (ArgentinaDatos)',
    category: 'Economía',
    description: 'Coeficiente de estabilización de referencia — serie diaria',
    agency: 'ArgentinaDatos',
    originalSource: 'BCRA — CER',
    endpointUrl: EJECUCION_ENDPOINTS.cer,
    frequency: 'Diaria',
    unit: 'Índice',
    coverage: 'Serie diaria desde 2002',
    docsUrl: DOCS.argentinaDatos,
    chartable: true,
    fetcher: async () => fromFechaValor(await fetchCer()),
  },
  {
    id: 'bonos-usd',
    name: 'Bonos soberanos USD (MEP)',
    category: 'Mercados',
    description:
      'Bonares y Globales hard-currency serie D (USD MEP) — Data912 · indicativo · solo precio',
    agency: 'Data912',
    originalSource: 'Data912 /live/arg_bonds (indicativo)',
    endpointUrl: ECONOMIA_ENDPOINTS.data912Bonds,
    frequency: 'Intradía',
    unit: 'USD (serie D)',
    coverage: 'AL29/30/35/AE38/AL41 + GD29/30/35/38/41/46 (sufijo D)',
    docsUrl: DOCS.data912,
    chartable: false,
    fetcher: async () => {
      const rows = filterBonosUsdMep(await fetchArgBonds())
      return rows.map((b) => ({
        fecha: new Date().toISOString(),
        ticker: b.ticker,
        familia: b.familia,
        last: b.last,
        pctChange: b.pctChange,
        bid: b.bid,
        ask: b.ask,
      }))
    },
  },
  {
    id: 'arg-stocks',
    name: 'Acciones argentinas (live)',
    category: 'Mercados',
    description: 'Cotizaciones live S&P Merval / BYMA — Data912 · indicativo',
    agency: 'Data912',
    originalSource: 'Data912 /live/arg_stocks (indicativo)',
    endpointUrl: ECONOMIA_ENDPOINTS.data912Stocks,
    frequency: 'Intradía',
    unit: 'ARS',
    coverage: 'Universo publicado por Data912',
    docsUrl: DOCS.data912,
    chartable: false,
    fetcher: async () => {
      const rows = await fetchArgStocks()
      return rows.map((q) => ({
        fecha: new Date().toISOString(),
        symbol: q.symbol,
        last: q.c,
        pctChange: q.pct_change,
        bid: q.px_bid,
        ask: q.px_ask,
        volume: q.v,
      }))
    },
  },
  {
    id: 'letras',
    name: 'LECAPs y BONCAPs',
    category: 'Mercados',
    description:
      'Letras capitalizables — TEM/TNA/TEA, días al vencimiento · BONCAP si ticker empieza con T',
    agency: 'ArgentinaDatos',
    originalSource: 'BYMA / ArgentinaDatos /finanzas/letras',
    endpointUrl: ECONOMIA_ENDPOINTS.letras,
    frequency: 'Intradía',
    unit: '% TEM / TNA',
    coverage: 'Universo publicado por AD',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const data = await fetchLetras()
      return toLetraRows(data).map((l) => ({
        fecha: data.fechaActualizacion,
        ticker: l.ticker,
        tipo: l.tipo,
        precioArs: l.precioArs,
        tnaPorcentaje: l.tnaPorcentaje,
        teaPorcentaje: l.teaPorcentaje,
        temPorcentaje: l.temPorcentaje,
        fechaVencimiento: l.fechaVencimiento,
        diasAlVencimiento: l.diasAlVencimiento,
        duracionAnios: l.duracionAnios,
      }))
    },
  },
  {
    id: 'ons-corp',
    name: 'Obligaciones negociables (corp)',
    category: 'Mercados',
    description:
      'ONs corporativas Data912 · serie D (USD MEP) por defecto · sin TIR',
    agency: 'Data912',
    originalSource: 'Data912 /live/arg_corp (indicativo)',
    endpointUrl: ECONOMIA_ENDPOINTS.data912Corp,
    frequency: 'Intradía',
    unit: 'precio (indicativo)',
    coverage: 'Sufijos D / C / O≈ARS',
    docsUrl: DOCS.data912,
    chartable: false,
    fetcher: async () => {
      const rows = filterOns(await fetchArgCorp(), 'D')
      return rows.map((q) => ({
        fecha: new Date().toISOString(),
        symbol: q.symbol,
        last: q.c,
        pctChange: q.pct_change,
        bid: q.px_bid,
        ask: q.px_ask,
        volume: q.v,
      }))
    },
  },
  {
    id: 'cedears',
    name: 'CEDEARs (live)',
    category: 'Mercados',
    description: 'CEDEARs Data912 · ARS / USD MEP / CCL · solo precios',
    agency: 'Data912',
    originalSource: 'Data912 /live/arg_cedears (indicativo)',
    endpointUrl: ECONOMIA_ENDPOINTS.data912Cedears,
    frequency: 'Intradía',
    unit: 'ARS / USD MEP / CCL',
    coverage: 'Universo publicado por Data912',
    docsUrl: DOCS.data912,
    chartable: false,
    fetcher: async () => {
      const rows = filterCedears(await fetchArgCedears(), 'ARS')
      return rows.map((q) => ({
        fecha: new Date().toISOString(),
        symbol: q.symbol,
        last: q.c,
        pctChange: q.pct_change,
        bid: q.px_bid,
        ask: q.px_ask,
        volume: q.v,
      }))
    },
  },
  {
    id: 'bcra-base-monetaria',
    name: 'Base monetaria (BCRA)',
    category: 'Economía',
    description: 'Base monetaria — BCRA Monetarias variable 15',
    agency: 'BCRA',
    originalSource: 'BCRA Estadísticas Monetarias v4 — variable 15',
    endpointUrl: ECONOMIA_ENDPOINTS.bcraMonetaria(BCRA_MONETARIA_VARS.baseMonetaria.id),
    frequency: 'Diaria',
    unit: 'millones ARS',
    coverage: 'Serie diaria BCRA',
    docsUrl: DOCS.bcra,
    chartable: true,
    fetcher: async () =>
      fromFechaValor(await fetchBcraMonetariaRecent(BCRA_MONETARIA_VARS.baseMonetaria.id)),
  },
  {
    id: 'bcra-badlar',
    name: 'BADLAR bancos privados',
    category: 'Economía',
    description: 'Tasa BADLAR bancos privados TNA — BCRA variable 7',
    agency: 'BCRA',
    originalSource: 'BCRA Estadísticas Monetarias v4 — variable 7',
    endpointUrl: ECONOMIA_ENDPOINTS.bcraMonetaria(BCRA_MONETARIA_VARS.badlar.id),
    frequency: 'Diaria',
    unit: '% TNA',
    coverage: 'Serie diaria BCRA',
    docsUrl: DOCS.bcra,
    chartable: true,
    fetcher: async () =>
      fromFechaValor(await fetchBcraMonetariaRecent(BCRA_MONETARIA_VARS.badlar.id)),
  },
  {
    id: 'bcra-tamar',
    name: 'TAMAR bancos privados',
    category: 'Economía',
    description: 'Tasa TAMAR bancos privados TNA — BCRA variable 44',
    agency: 'BCRA',
    originalSource: 'BCRA Estadísticas Monetarias v4 — variable 44',
    endpointUrl: ECONOMIA_ENDPOINTS.bcraMonetaria(BCRA_MONETARIA_VARS.tamar.id),
    frequency: 'Diaria',
    unit: '% TNA',
    coverage: 'Serie diaria BCRA',
    docsUrl: DOCS.bcra,
    chartable: true,
    fetcher: async () =>
      fromFechaValor(await fetchBcraMonetariaRecent(BCRA_MONETARIA_VARS.tamar.id)),
  },
  {
    id: 'bcra-depositos-30d',
    name: 'Tasa de depósitos a 30 días',
    category: 'Economía',
    description: 'Tasa de interés de depósitos a 30 días TNA — BCRA variable 12',
    agency: 'BCRA',
    originalSource: 'BCRA Estadísticas Monetarias v4 — variable 12',
    endpointUrl: ECONOMIA_ENDPOINTS.bcraMonetaria(BCRA_MONETARIA_VARS.depositos30d.id),
    frequency: 'Diaria',
    unit: '% TNA',
    coverage: 'Serie diaria BCRA',
    docsUrl: DOCS.bcra,
    chartable: true,
    fetcher: async () =>
      fromFechaValor(await fetchBcraMonetariaRecent(BCRA_MONETARIA_VARS.depositos30d.id)),
  },
  {
    id: 'bcra-politica-monetaria',
    name: 'Tasa de política monetaria (discontinuada)',
    category: 'Economía',
    description:
      'Tasa de política monetaria TNA — BCRA variable 160 (discontinuada; última obs. 2025-07-10)',
    agency: 'BCRA',
    originalSource: 'BCRA Estadísticas Monetarias v4 — variable 160',
    endpointUrl: ECONOMIA_ENDPOINTS.bcraMonetaria(160),
    frequency: 'Diaria',
    unit: '% TNA',
    coverage: 'Discontinuada — BCRA dejó de publicar tras 2025-07-10',
    docsUrl: DOCS.bcra,
    chartable: true,
    fetcher: async () => fromFechaValor(await fetchBcraMonetariaRecent(160)),
  },
  {
    id: 'bcra-cer',
    name: 'CER',
    category: 'Economía',
    description: 'Coeficiente de estabilización de referencia — BCRA variable 30',
    agency: 'BCRA',
    originalSource: 'BCRA Estadísticas Monetarias v4 — variable 30',
    endpointUrl: ECONOMIA_ENDPOINTS.bcraMonetaria(BCRA_MONETARIA_VARS.cer.id),
    frequency: 'Diaria',
    unit: 'Índice',
    coverage: 'Serie diaria BCRA',
    docsUrl: DOCS.bcra,
    chartable: true,
    fetcher: async () =>
      fromFechaValor(await fetchBcraMonetariaRecent(BCRA_MONETARIA_VARS.cer.id)),
  },
  {
    id: 'bcra-uva',
    name: 'UVA (BCRA)',
    category: 'Economía',
    description: 'Unidad de valor adquisitivo — BCRA variable 31',
    agency: 'BCRA',
    originalSource: 'BCRA Estadísticas Monetarias v4 — variable 31',
    endpointUrl: ECONOMIA_ENDPOINTS.bcraMonetaria(BCRA_MONETARIA_VARS.uva.id),
    frequency: 'Diaria',
    unit: 'ARS',
    coverage: 'Serie diaria BCRA',
    docsUrl: DOCS.bcra,
    chartable: true,
    fetcher: async () =>
      fromFechaValor(await fetchBcraMonetariaRecent(BCRA_MONETARIA_VARS.uva.id)),
  },
  {
    id: 'bcra-depositos',
    name: 'Depósitos en pesos (público + privado NF)',
    category: 'Economía',
    description:
      'Depósitos en pesos de los sectores público y privados no financieros — BCRA variable 91',
    agency: 'BCRA',
    originalSource: 'BCRA Estadísticas Monetarias v4 — variable 91',
    endpointUrl: ECONOMIA_ENDPOINTS.bcraMonetaria(BCRA_MONETARIA_VARS.depositos.id),
    frequency: 'Diaria',
    unit: 'millones ARS',
    coverage: 'Serie diaria BCRA',
    docsUrl: DOCS.bcra,
    chartable: true,
    fetcher: async () =>
      fromFechaValor(await fetchBcraMonetariaRecent(BCRA_MONETARIA_VARS.depositos.id)),
  },
  {
    id: 'bcra-prestamos',
    name: 'Préstamos al sector privado',
    category: 'Economía',
    description:
      'Préstamos de las entidades financieras al sector privado — BCRA variable 26',
    agency: 'BCRA',
    originalSource: 'BCRA Estadísticas Monetarias v4 — variable 26',
    endpointUrl: ECONOMIA_ENDPOINTS.bcraMonetaria(BCRA_MONETARIA_VARS.prestamos.id),
    frequency: 'Diaria',
    unit: 'millones ARS',
    coverage: 'Serie diaria BCRA',
    docsUrl: DOCS.bcra,
    chartable: true,
    fetcher: async () =>
      fromFechaValor(await fetchBcraMonetariaRecent(BCRA_MONETARIA_VARS.prestamos.id)),
  },
  {
    id: 'plazo-fijo',
    name: 'Plazo fijo ARS (por banco)',
    category: 'Economía',
    description: 'TNA clientes / no clientes publicadas por entidad bancaria',
    agency: 'ArgentinaDatos',
    originalSource: 'Bancos / scrapes ArgentinaDatos',
    endpointUrl: AHORRO_ENDPOINTS.plazoFijo,
    frequency: 'Snapshot frecuente',
    unit: '% TNA',
    coverage: 'Bancos con TNA publicada',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () =>
      toPlazoFijoRows(await fetchPlazoFijo()).map((r) => ({
        fecha: new Date().toISOString().slice(0, 10),
        entidad: r.entidad,
        tnaClientes: r.tnaClientes,
        tnaNoClientes: r.tnaNoClientes,
        tnaBest: r.tnaBest,
      })),
  },
  {
    id: 'hipotecarios-uva',
    name: 'Créditos hipotecarios UVA',
    category: 'Economía',
    description: 'TNA (ratio) y metadata de plazo / cuota-ingreso / financiamiento',
    agency: 'ArgentinaDatos',
    originalSource: 'Bancos / ArgentinaDatos /finanzas/creditos/hipotecariosUva',
    endpointUrl: AHORRO_ENDPOINTS.hipotecariosUva,
    frequency: 'Snapshot',
    unit: '% TNA',
    coverage: 'Bancos con oferta UVA publicada',
    docsUrl: `${DOCS.argentinaDatos}operations/get-finanzas-creditos-hipotecarios-uva`,
    chartable: false,
    fetcher: async () =>
      toHipotecarioUvaRows(await fetchHipotecariosUva()).map((r) => ({
        fecha: new Date().toISOString().slice(0, 10),
        entidad: r.entidad,
        nombreComercial: r.nombreComercial,
        tnaPercent: r.tnaPercent,
        plazoMaxAnios: r.plazoMaxAnios,
        relacionCuotaIngreso: r.relacionCuotaIngreso,
        financiamiento: r.financiamiento,
      })),
  },
  {
    id: 'rendimientos-ars',
    name: 'Billeteras cripto ARS (APY)',
    category: 'Economía',
    description: 'APY en pesos de billeteras y exchanges cripto (rendimientos)',
    agency: 'ArgentinaDatos',
    originalSource: 'Exchanges / scrapes ArgentinaDatos',
    endpointUrl: AHORRO_ENDPOINTS.rendimientos,
    frequency: 'Diaria',
    unit: '% APY',
    coverage: 'Entidades con APY ARS',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const entities = await fetchRendimientos()
      const rows: DatasetRow[] = []
      for (const e of entities) {
        for (const r of e.rendimientos) {
          if (r.moneda.toUpperCase() !== 'ARS') continue
          rows.push({
            fecha: r.fecha ?? new Date().toISOString().slice(0, 10),
            entidad: e.entidad,
            apy: r.apy,
            moneda: r.moneda,
          })
        }
      }
      return rows
    },
  },
  {
    id: 'cuentas-remuneradas-ars',
    name: 'Cuentas remuneradas y billeteras ARS',
    category: 'Economía',
    description: 'TNA, TEA, tope y condiciones de cuentas remuneradas y billeteras en pesos',
    agency: 'ArgentinaDatos',
    originalSource: 'Bancos / billeteras / ArgentinaDatos',
    endpointUrl: AHORRO_ENDPOINTS.cuentasRemuneradasArs,
    frequency: 'Diaria',
    unit: '% TNA',
    coverage: 'Entidades con tasa ARS publicada',
    docsUrl: `${DOCS.argentinaDatos}operations/get-finanzas-fci-otros-fecha`,
    chartable: false,
    fetcher: async () =>
      toCuentaRemuneradaArsRows(await fetchCuentasRemuneradasArs()).map((r) => ({
        fecha: r.fecha ?? new Date().toISOString().slice(0, 10),
        entidad: r.nombre,
        tna: r.tnaPercent,
        tea: r.teaPercent,
        tope: r.tope,
        plazoMinDias: r.plazoMinDias,
        plazoMaxDias: r.plazoMaxDias,
        condiciones: r.condicionesCorto ?? r.condiciones,
        condicionesEspeciales: r.condicionesEspeciales,
      })),
  },
  {
    id: 'cuentas-remuneradas-usd',
    name: 'Cuentas remuneradas USD',
    category: 'Economía',
    description: 'Tasa anual y tope de cuentas remuneradas en dólares',
    agency: 'ArgentinaDatos',
    originalSource: 'Bancos / brokers / ArgentinaDatos',
    endpointUrl: AHORRO_ENDPOINTS.cuentasRemuneradasUsd,
    frequency: 'Snapshot',
    unit: '% TNA',
    coverage: 'Entidades con tasa USD publicada',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () =>
      (await fetchCuentasRemuneradasUsd()).map((r) => ({
        fecha: new Date().toISOString().slice(0, 10),
        entidad: r.entidad,
        tna: rateToPercent(r.tasa),
        tope: r.tope ?? null,
      })),
  },
  {
    id: 'fci-comparatasas',
    name: 'FCI ComparaTasas (curated)',
    category: 'Mercados',
    description: 'Fondos/clases curated con TNA estimada y patrimonio',
    agency: 'ArgentinaDatos',
    originalSource: 'CAFCI / ComparaTasas / ArgentinaDatos',
    endpointUrl: AHORRO_ENDPOINTS.fciComparatasas,
    frequency: 'Diaria',
    unit: '% TNA est. / ARS patrimonio',
    coverage: 'Subset publicado en ComparaTasas',
    docsUrl: DOCS.argentinaDatos,
    chartable: false,
    fetcher: async () => {
      const data = await fetchFciComparatasas()
      return data.fondos.map((f) => ({
        fecha: f.fecha ?? data.fechaActualizacion.slice(0, 10),
        nombre: f.nombre,
        tipoRenta: f.tipoRenta,
        moneda: f.moneda,
        tnaEstimada: f.rendimientos?.tnaEstimada ?? null,
        unMes: f.rendimientos?.unMes ?? null,
        patrimonio: f.patrimonio ?? null,
        administradora: f.administradora ?? null,
      }))
    },
  },
  {
    id: 'comparadolar-usd',
    name: 'Dólar por proveedor (USD)',
    category: 'Economía',
    description: 'Cotizaciones USD por proveedor — bid/ask, tipo, flags',
    agency: 'ComparaDólar',
    originalSource: 'ComparaDólar aggregators',
    endpointUrl: COMPARADOLAR_ENDPOINTS.asset('usd'),
    frequency: 'Intradía',
    unit: 'ARS/USD',
    coverage: 'Proveedores listados en ComparaDólar',
    docsUrl: DOCS.comparaDolar,
    chartable: false,
    fetcher: async () =>
      (await fetchComparaDolarProviders('usd')).map((p) => ({
        fecha: (p.lastSeenAt ?? new Date().toISOString()).slice(0, 10),
        proveedor: providerLabel(p),
        slug: p.slug,
        bid: p.bid,
        ask: p.ask,
        spreadPct: spreadPct(p),
        usdType: p.usdType ?? null,
        pct_variation: p.pct_variation ?? null,
        is24x7: p.is24x7 ?? null,
        isBank: p.isBank ?? null,
      })),
  },
]

const BY_ID = new Map(DATASETS.map((d) => [d.id, d]))

export function getDataset(id: string): DatasetDefinition | undefined {
  return BY_ID.get(id)
}

export function listDatasets(): DatasetDefinition[] {
  return DATASETS
}

/** Text search across name, description, agency, category and id. */
export function searchDatasets(query: string): DatasetDefinition[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...DATASETS]
  return DATASETS.filter((d) => {
    const haystack = [
      d.id,
      d.name,
      d.description,
      d.agency,
      d.category,
      d.originalSource,
      d.unit,
      d.frequency,
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}

export function countByCategory(): Record<DatasetCategory, number> {
  const counts: Record<DatasetCategory, number> = {
    Economía: 0,
    Mercados: 0,
    Gobierno: 0,
    Sociedad: 0,
    Territorio: 0,
  }
  for (const d of DATASETS) counts[d.category] += 1
  return counts
}

/** Latest non-empty `fecha` in ascending-or-mixed rows (ISO-ish strings). */
export function lastDataDate(rows: DatasetRow[]): string | null {
  let best: string | null = null
  for (const row of rows) {
    const f = row.fecha
    if (typeof f !== 'string' || !f) continue
    if (best == null || f > best) best = f
  }
  return best
}
