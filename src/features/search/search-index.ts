/**
 * Static search registry.
 *
 * Pages come from the header nav and each section sub-nav (dashboard links that
 * repeat the section root are skipped). Datasets come from the catalog.
 * Panels and cards are listed in `registerBlocks`.
 *
 * To add a panel or card:
 * 1. Use the visible title (`DashboardPanel` `title`, or `MetricCard` / `KpiSlot` `label`).
 * 2. Pass the page path and a section label (usually the page name).
 * 3. Omit `panelKey` to use slug(title). Set it when the component passes `panelKey`,
 *    or when two blocks on the same page would otherwise share a slug.
 * 4. Add keywords only for words that are not already in the title, the section,
 *    or the synonym list in `match.ts`.
 */
import { APP_NAV_ITEMS } from '@/components/layout/app-nav'
import { DATASETS } from '@/features/datasets/catalog'
import { ECONOMIA_NAV } from '@/features/economia/economia-nav'
import { GOBIERNO_NAV } from '@/features/gobierno/gobierno-nav'
import { SOCIEDAD_NAV } from '@/features/sociedad/sociedad-nav'
import { TERRITORIO_NAV } from '@/features/territorio/territorio-nav'
import { slugifyPanelKey } from '@/lib/panel-key'
import { BCRA_MONETARIA_VARS } from '@/services/economia'
import type { BcraMonetariaKey } from '@/types/economia'

export type SearchKind = 'page' | 'panel' | 'card' | 'dataset'

export interface SearchEntry {
  id: string
  kind: SearchKind
  title: string
  /** Shown as secondary text: area, page, or dataset category. */
  section: string
  path: string
  panelKey?: string
  datasetId?: string
  keywords: string[]
}

interface BlockSpec {
  title: string
  panelKey?: string
  keywords?: string[]
}

type BlockInput = string | BlockSpec

const PAGE_KEYWORDS: Record<string, string[]> = {
  '/': ['inicio', 'resumen'],
  '/economia': ['dashboard'],
  '/gobierno': ['dashboard', 'congreso', 'presidente'],
  '/sociedad': ['dashboard'],
  '/territorio': ['dashboard', 'mapa'],
  '/datos': ['dataset', 'catalogo'],
  '/economia/inflacion': ['ipc', 'precios'],
  '/economia/rem': ['expectativas', 'bcra', 'relevamiento'],
  '/economia/tipo-de-cambio': ['dolar', 'blue', 'mep', 'ccl'],
  '/economia/ahorro': ['plazo fijo', 'tasas', 'billetera', 'cuenta remunerada'],
  '/economia/creditos': ['prestamo', 'personal', 'cft'],
  '/economia/fci': ['fondo', 'cuotaparte', 'patrimonio'],
  '/economia/mercado': ['broker', 'comision', 'cobro', 'fal', 'mcp'],
  '/economia/letras': ['lecap', 'boncap'],
  '/economia/riesgo-pais': ['embi', 'rp'],
  '/economia/reservas': ['bcra'],
  '/economia/actividad-economica': ['emae'],
  '/economia/bonos': ['cer'],
  '/economia/bonos-usd': ['al30', 'gd30', 'mep'],
  '/economia/ons': ['obligaciones negociables'],
  '/economia/cedears': ['cedear'],
  '/economia/monetario': ['badlar', 'tamar', 'cer', 'uva', 'base monetaria'],
  '/gobierno/diputados': ['congreso', 'bancas'],
  '/gobierno/senadores': ['congreso', 'senado'],
  '/gobierno/votaciones': ['actas'],
  '/gobierno/presupuesto': ['fiscal'],
  '/gobierno/presupuesto-nacional': [
    'gasto',
    'finalidad',
    'devengado',
    'ejecucion',
    'pib',
  ],
  '/gobierno/ingresos-gastos': ['fiscal', 'imig'],
  '/gobierno/presidencia': ['presidente', 'icg', 'confianza', 'mandato'],
  '/gobierno/elecciones': [
    'elecciones',
    '2027',
    'polymarket',
    'predicciones',
    'milei',
    'kicillof',
    'apuestas',
    'presidente',
  ],
  '/sociedad/empleo': ['desempleo', 'desocupacion', 'trabajo'],
  '/sociedad/pobreza': ['indigencia'],
  '/sociedad/poblacion': ['habitantes'],
  '/sociedad/feriados': ['calendario', 'feriado', 'bancario'],
  '/territorio/provincias': ['mapa', 'poblacion'],
  '/territorio/mapa-fiscal': [
    'mapa',
    'fiscal',
    'provincias',
    'deficit',
    'superavit',
    'hacienda',
    'ejecucion',
  ],
  '/territorio/mapa-gasto': [
    'mapa',
    'gasto',
    'presupuesto',
    'provincias',
    'devengado',
    'nacional',
  ],
  '/territorio/delitos': ['mapa', 'delito', 'snic', 'seguridad', 'crimen'],
}

const MONETARIO_CARD_KEYS = [
  'badlar',
  'tamar',
  'depositos30d',
  'cer',
  'uva',
  'baseMonetaria',
  'depositos',
  'prestamos',
] as const satisfies readonly BcraMonetariaKey[]

const MONETARIO_STOCK_KEYS = [
  'baseMonetaria',
  'depositos',
  'prestamos',
] as const satisfies readonly BcraMonetariaKey[]

function page(title: string, path: string, section: string): SearchEntry {
  return {
    id: `page:${path}`,
    kind: 'page',
    title,
    section,
    path,
    keywords: PAGE_KEYWORDS[path] ?? [],
  }
}

function block(
  kind: 'panel' | 'card',
  path: string,
  section: string,
  input: BlockInput,
): SearchEntry {
  const spec = typeof input === 'string' ? { title: input } : input
  const panelKey = spec.panelKey ?? slugifyPanelKey(spec.title)
  return {
    id: `${kind}:${path}:${panelKey}`,
    kind,
    title: spec.title,
    section,
    path,
    panelKey,
    keywords: spec.keywords ?? [],
  }
}

function pagesFromNav(): SearchEntry[] {
  const entries: SearchEntry[] = APP_NAV_ITEMS.map((item) =>
    page(item.label, item.to, 'Principal'),
  )

  const areas = [
    { links: ECONOMIA_NAV, section: 'Economía' },
    { links: GOBIERNO_NAV, section: 'Gobierno' },
    { links: SOCIEDAD_NAV, section: 'Sociedad' },
    { links: TERRITORIO_NAV, section: 'Territorio' },
  ] as const

  for (const area of areas) {
    for (const link of area.links) {
      if ('exact' in link && link.exact) continue
      entries.push(page(link.label, link.to, area.section))
    }
  }

  return entries
}

function registerBlocks(): SearchEntry[] {
  const entries: SearchEntry[] = []
  const add = (
    kind: 'panel' | 'card',
    path: string,
    section: string,
    items: BlockInput[],
  ) => {
    for (const item of items) entries.push(block(kind, path, section, item))
  }

  add('card', '/', 'Overview', [
    'Dólar oficial',
    'Dólar blue',
    'MEP',
    'CCL / brecha',
    'Inflación mensual',
    'Inflación YoY',
    'EMAE YoY (original)',
    'Riesgo país',
    'Reservas BCRA',
    'Mejor plazo fijo',
    {
      title: 'Mejor cuenta / billetera',
      panelKey: 'mejor-billetera-ars',
      keywords: ['cuenta remunerada', 'T+0', 'ARS'],
    },
    'Mejor dólar (venta)',
    'AL30D',
    'GD30D',
    'Spread GD30\u2212AL30',
    'Mejor LECAP (TEM)',
    'Desempleo',
    'Pobreza',
    'Salario real',
    'Población',
  ])
  add('panel', '/', 'Overview', [
    'Cotizaciones vs. oficial',
    'Cotizaciones USD',
    'Tipo de cambio',
    'Inflación',
    'EMAE',
    { title: 'Riesgo país', panelKey: 'riesgo-pais-chart' },
    'Reservas',
    { title: 'Bonos USD', panelKey: 'bonos-usd-tabla' },
    'AL vs GD por vencimiento',
    'Diputados',
    'Senado',
    'Resultado fiscal',
    'Últimas votaciones',
    'Provincias · top 10',
  ])

  add('card', '/economia', 'Economía', [
    'Dólar oficial',
    'Dólar blue',
    'MEP / CCL',
    'Inflación mensual',
    'Inflación YoY',
    'EMAE YoY (original)',
    'Riesgo país',
    'Reservas',
    'AL30D',
    'GD30D',
    'Spread GD30\u2212AL30',
    'BADLAR',
  ])
  add('panel', '/economia', 'Economía', [
    'Cotizaciones vs. oficial',
    'Cotizaciones USD',
    'Tipo de cambio',
    'Inflación',
    'EMAE',
    { title: 'Riesgo país', panelKey: 'riesgo-pais-chart' },
    { title: 'Reservas', panelKey: 'reservas-chart' },
    'Bonos CER',
    'Bonos USD',
    'Tasas hoy',
    'Monetario y tasas',
    'Mercado · gainers',
    'Mercado · losers',
  ])

  add('panel', '/economia/inflacion', 'Inflación', [
    'Inflación',
    {
      title: 'Inflación acumulada por presidente',
      panelKey: 'inflacion-acumulada-presidentes',
      keywords: ['mandato', 'presidente', 'acumulada'],
    },
  ])
  add('panel', '/economia/rem', 'REM', [
    {
      title: 'Inflación: expectativas versus realidad',
      panelKey: 'rem-inflacion-expectativas',
      keywords: ['ipc', 'rem', 'expectativas'],
    },
    {
      title: 'Dashboard REM',
      panelKey: 'rem-dashboard',
      keywords: ['ultimo', 'informe', 'expectativas'],
    },
  ])
  add('panel', '/economia/tipo-de-cambio', 'Tipo de cambio', [
    'Tipo de cambio',
    'Últimas cotizaciones',
    'Dólar por proveedor',
    'Histórico proveedor',
    {
      title: 'Cotizaciones de otras monedas',
      panelKey: 'cotizaciones-otras-monedas',
      keywords: ['euro', 'real', 'peso uruguayo', 'peso chileno', 'eur', 'brl'],
    },
  ])
  add('card', '/economia/ahorro', 'Ahorro y tasas', [
    'Mejor PF TNA',
    'Mediana PF TNA',
    {
      title: 'Mejor cuenta / billetera',
      panelKey: 'mejor-billetera',
      keywords: ['cuenta remunerada', 'T+0', 'ARS'],
    },
    'Mejor money market',
    'Inflación mensual',
    'Mejor hipotecario UVA',
  ])
  add('panel', '/economia/ahorro', 'Ahorro y tasas', [
    'Tasa real hoy',
    'Plazo fijo por banco',
    {
      title: 'Cuentas remuneradas y billeteras (ARS)',
      panelKey: 'billeteras-cuentas-remuneradas-ars',
      keywords: ['cuenta remunerada', 'T+0', 'TNA', 'tope'],
    },
    { title: 'Billeteras cripto (APY)', keywords: ['exchange'] },
    'Cuentas remuneradas USD',
    'FCI money market (ARS)',
    'Histórico fondo',
    'Créditos hipotecarios UVA',
    'Tabla hipotecarios UVA',
    'Tasa real — fórmula',
    {
      title: 'Plazo fijo UVA con pago periódico',
      panelKey: 'plazo-fijo-uva-pago-periodico',
      keywords: ['uva', 'plazo fijo', 'periodico'],
    },
    {
      title: 'Plazo fijo precancelable',
      panelKey: 'plazo-fijo-precancelable',
      keywords: ['precancelable', 'plazo fijo'],
    },
    {
      title: 'Plazo fijo en dólares',
      panelKey: 'plazo-fijo-usd',
      keywords: ['usd', 'plazo fijo'],
    },
    {
      title: 'Cauciones',
      panelKey: 'cauciones',
      keywords: ['caución', 'caución bursátil', 'tasa'],
    },
    {
      title: 'Criptopesos',
      panelKey: 'criptopesos',
      keywords: ['token', 'peso tokenizado'],
    },
    {
      title: 'Rendimientos por entidad',
      panelKey: 'rendimientos-por-entidad',
      keywords: ['apy', 'exchange'],
    },
    {
      title: 'Remesas y cuentas del exterior',
      panelKey: 'remesas',
      keywords: ['remesa', 'cuenta usd'],
    },
  ])
  add('panel', '/economia/creditos', 'Créditos', [
    {
      title: 'Préstamos personales',
      panelKey: 'prestamos-personales',
      keywords: ['prestamo', 'cft', 'tna'],
    },
    {
      title: 'Préstamos personales · catálogo',
      panelKey: 'prestamos-personales-bcra',
      keywords: ['catalogo', 'tea maxima'],
    },
  ])
  add('panel', '/economia/fci', 'FCI', [
    {
      title: 'FCI por categoría',
      panelKey: 'fci-categoria',
      keywords: ['mercado de dinero', 'renta fija', 'renta variable'],
    },
    {
      title: 'FCI · patrimonio histórico',
      panelKey: 'fci-mercado-historico',
      keywords: ['industria', 'patrimonio'],
    },
    {
      title: 'Fondos comunes de inversión',
      panelKey: 'fci-fondos',
      keywords: ['listado', 'fondos'],
    },
    {
      title: 'Histórico de fondo',
      panelKey: 'fci-fondo-historico',
      keywords: ['cuotaparte', 'vcp'],
    },
    {
      title: 'Comparación de tasas FCI',
      panelKey: 'fci-comparatasas',
      keywords: ['comparatasas', 'tna'],
    },
  ])
  add('panel', '/economia/mercado', 'Mercado', [
    {
      title: 'Comisiones de brokers',
      panelKey: 'brokers-comisiones',
      keywords: ['broker', 'arancel'],
    },
    {
      title: 'Comisiones de cobro',
      panelKey: 'cobros-comisiones',
      keywords: ['cobro', 'qr', 'pos'],
    },
    {
      title: 'Fondo de asistencia laboral',
      panelKey: 'fal',
      keywords: ['fal', 'asistencia laboral'],
    },
    {
      title: 'Proveedores MCP',
      panelKey: 'mcp',
      keywords: ['mcp'],
    },
  ])
  add('card', '/economia/letras', 'Letras', [
    'Mejor TEM',
    'TEM mediana',
    'Cantidad',
    'Más corta',
    'Más larga',
  ])
  add('panel', '/economia/letras', 'Letras', ['Curva de rendimientos', 'Tabla de letras'])
  add('card', '/economia/riesgo-pais', 'Riesgo país', [
    'Actual (intradía)',
    {
      title: 'Riesgo país · último',
      panelKey: 'riesgo-pais-ultimo',
      keywords: ['cierre', 'ultimo'],
    },
  ])
  add('panel', '/economia/riesgo-pais', 'Riesgo país', ['Riesgo país'])
  add('panel', '/economia/reservas', 'Reservas', ['Reservas internacionales'])
  add('panel', '/economia/actividad-economica', 'Actividad', [
    'Actividad económica',
    'EMAE YoY',
  ])
  add('panel', '/economia/bonos', 'Bonos CER', ['Bonos CER'])
  add('panel', '/economia/bonos-usd', 'Bonos USD', [
    'Bonares (ley local)',
    'Globales (ley NY)',
    'AL vs GD por vencimiento',
    'Precio por vencimiento',
    'Spread GD \u2212 AL %',
    'Pares AL/AE vs GD',
    {
      title: 'Histórico de bono',
      panelKey: 'historico-bono',
      keywords: ['al30', 'gd30'],
    },
  ])
  add('card', '/economia/ons', 'ONs', [
    'Operadas',
    'Mayor suba',
    'Mayor baja',
    'Volumen total',
  ])
  add('panel', '/economia/ons', 'ONs', ['Tabla de ONs'])
  add('card', '/economia/cedears', 'CEDEARs', [
    'Cantidad',
    '% en suba',
    'Mayor suba',
    'Mayor baja',
  ])
  add('panel', '/economia/cedears', 'CEDEARs', [
    'Mayores subas',
    'Mayores bajas',
    'Tabla de CEDEARs',
  ])
  add(
    'card',
    '/economia/monetario',
    'Monetario',
    MONETARIO_CARD_KEYS.map((key) => BCRA_MONETARIA_VARS[key].shortLabel),
  )
  add('panel', '/economia/monetario', 'Monetario', [
    'Tasas hoy',
    'Tasas',
    'CER y UVA',
    ...MONETARIO_STOCK_KEYS.map((key) => BCRA_MONETARIA_VARS[key].label),
  ])

  add('card', '/gobierno', 'Gobierno', [
    'Bloque mayoritario · Diputados',
    'Bloque mayoritario · Senado',
    { title: 'Votaciones', panelKey: 'votaciones-anio', keywords: ['actas'] },
    {
      title: 'Elecciones 2027 · Polymarket',
      panelKey: 'elecciones-2027-polymarket',
      keywords: ['predicciones', 'apuestas', 'milei', 'kicillof', 'presidente'],
    },
    'Resultado primario · último mes',
  ])
  add('panel', '/gobierno', 'Gobierno', [
    'Diputados · composición',
    'Senado · composición',
    'Últimas votaciones',
    'Ingresos y gastos · 12m',
    'Resultado fiscal',
    {
      title: 'Eventos presidenciales',
      panelKey: 'eventos-presidenciales',
      keywords: ['asuncion', 'elecciones', 'presidente', 'cronologia'],
    },
  ])
  add('panel', '/gobierno/diputados', 'Diputados', [
    'Composición por bloque',
    'Bancas por bloque',
    { title: 'Distribución por provincia', panelKey: 'distribucion-provincia' },
    {
      title: 'Matriz provincia × bloque',
      panelKey: 'matriz-provincia-bloque',
      keywords: ['heatmap', 'mapa de calor'],
    },
    'Nómina',
  ])
  add('panel', '/gobierno/senadores', 'Senadores', [
    'Composición por bloque',
    'Bancas por bloque',
    { title: 'Distribución por provincia', panelKey: 'distribucion-provincia' },
    {
      title: 'Matriz provincia × bloque',
      panelKey: 'matriz-provincia-bloque',
      keywords: ['heatmap', 'mapa de calor'],
    },
    'Nómina vigente',
  ])
  add('panel', '/gobierno/votaciones', 'Votaciones', [
    { title: 'Actas', panelKey: 'actas' },
    {
      title: 'Detalle de votación',
      keywords: ['voto por provincia', 'voto por bloque', 'heatmap', 'senado'],
    },
  ])
  add('panel', '/gobierno/presupuesto', 'Presupuesto', [
    'Ingresos y gastos · 12m',
    'Resultado primario y financiero',
    'Serie mensual',
    'Metadatos de fuente',
  ])
  add('card', '/gobierno/presupuesto-nacional', 'Presupuesto nacional', [
    { title: 'Devengado último cerrado', panelKey: 'devengado-ultimo-cerrado' },
    { title: 'Variación real', panelKey: 'variacion-real-devengado' },
    { title: 'Servicios sociales', panelKey: 'share-servicios-sociales' },
    { title: 'Año parcial', panelKey: 'devengado-parcial' },
  ])
  add('panel', '/gobierno/presupuesto-nacional', 'Presupuesto nacional', [
    'Presupuesto nacional',
    {
      title: 'Funciones de la finalidad',
      panelKey: 'funciones-finalidad',
      keywords: ['funcion', 'finalidad'],
    },
    {
      title: 'Presupuesto y ejecución',
      panelKey: 'presupuesto-vs-ejecucion',
      keywords: ['vigente', 'presupuestado', 'devengado'],
    },
    {
      title: 'Recursos y gasto',
      panelKey: 'recursos-vs-gasto',
      keywords: ['resultado', 'recursos'],
    },
  ])
  add('panel', '/gobierno/ingresos-gastos', 'Ingresos/gastos', ['Flujo fiscal'])
  add('card', '/gobierno/presidencia', 'Presidencia', [
    {
      title: 'ICG · último',
      panelKey: 'confianza-gobierno-ultimo',
      keywords: ['icg', 'confianza', 'gobierno'],
    },
  ])
  add('panel', '/gobierno/presidencia', 'Presidencia', [
    {
      title: 'Índice de confianza en el gobierno',
      panelKey: 'confianza-gobierno',
      keywords: ['icg', 'utdt', 'confianza'],
    },
    {
      title: 'Presidentes',
      panelKey: 'presidentes-mandatos',
      keywords: ['mandato', 'timeline', 'presidente'],
    },
  ])
  const ELECCIONES_KEYWORDS = [
    'polymarket',
    'predicciones',
    'apuestas',
    'milei',
    'kicillof',
  ]
  add('card', '/gobierno/elecciones', 'Elecciones 2027', [
    {
      title: 'Favorito · Presidente 2027',
      panelKey: 'elecciones-candidato-1',
      keywords: [...ELECCIONES_KEYWORDS, 'candidato'],
    },
    {
      title: '2.º candidato · Presidente 2027',
      panelKey: 'elecciones-candidato-2',
      keywords: ['polymarket', 'kicillof', 'candidato'],
    },
  ])
  add('panel', '/gobierno/elecciones', 'Elecciones 2027', [
    {
      title: 'Ganador presidencial 2027',
      panelKey: 'elecciones-probabilidades',
      keywords: ELECCIONES_KEYWORDS,
    },
    {
      title: 'Evolución de las probabilidades',
      panelKey: 'elecciones-evolucion',
      keywords: ELECCIONES_KEYWORDS,
    },
    {
      title: 'Otros mercados sobre Argentina',
      panelKey: 'elecciones-otros-mercados',
      keywords: ['polymarket', 'predicciones', 'apuestas', 'dolarizacion', 'inflacion'],
    },
  ])

  add('card', '/sociedad', 'Sociedad', [
    'Desocupación',
    'Empleo',
    'Actividad',
    'Pobreza (personas)',
    'Línea indigencia',
    'Población',
    'Salario real (idx)',
  ])
  add('panel', '/sociedad', 'Sociedad', [
    'Mercado de trabajo (último trimestre)',
    'Mercado laboral',
    'Empleo · historial',
    'Pobreza',
    'Pobreza · historial',
    'Salarios',
    'Indicadores sociales',
  ])
  add('panel', '/sociedad/empleo', 'Empleo', ['Empleo'])
  add('panel', '/sociedad/pobreza', 'Pobreza', [
    'Pobreza',
    'Líneas de pobreza e indigencia',
  ])
  add('panel', '/sociedad/poblacion', 'Población', ['Población'])
  add('panel', '/sociedad/feriados', 'Feriados', [
    {
      title: 'Feriados del año',
      panelKey: 'feriados-anio',
      keywords: ['calendario', 'inamovible', 'puente'],
    },
    {
      title: 'Feriados bancarios',
      panelKey: 'feriados-bancarios',
      keywords: ['banco', 'calendario'],
    },
  ])

  add('panel', '/territorio', 'Territorio', [
    'Mapa · población provincial',
    'Detalle provincia',
    'Ranking poblacional',
  ])
  add('panel', '/territorio/provincias', 'Provincias', ['Provincias', 'Detalle'])
  add('panel', '/territorio/mapa-fiscal', 'Mapa fiscal', [
    {
      title: 'Mapa fiscal provincial',
      panelKey: 'mapa-fiscal-provincial',
      keywords: ['coropleta', 'deficit', 'superavit', 'ingresos', 'gastos'],
    },
    {
      title: 'Ranking provincial',
      panelKey: 'ranking-fiscal-provincial',
      keywords: ['ranking'],
    },
  ])
  add('card', '/territorio/mapa-gasto', 'Mapa del gasto', [
    { title: 'Mayor valor', panelKey: 'mayor-valor-gasto-nacional' },
    { title: 'Menor valor', panelKey: 'menor-valor-gasto-nacional' },
    { title: 'Jurisdicciones', panelKey: 'jurisdicciones-gasto-nacional' },
  ])
  add('panel', '/territorio/mapa-gasto', 'Mapa del gasto', [
    {
      title: 'Mapa del gasto nacional',
      panelKey: 'mapa-gasto-nacional',
      keywords: ['coropleta', 'provincias', 'devengado'],
    },
    {
      title: 'Ranking provincial',
      panelKey: 'ranking-gasto-nacional',
      keywords: ['ranking'],
    },
    {
      title: 'Fuera del mapa',
      panelKey: 'gasto-nacional-fuera-mapa',
      keywords: ['nacional', 'interprovincial', 'no clasificado', 'caba'],
    },
  ])
  add('card', '/territorio/delitos', 'Delitos', [
    { title: 'Total país', panelKey: 'total-pais-delitos', keywords: ['hechos'] },
    { title: 'Mayor valor', panelKey: 'mayor-valor-delitos' },
    {
      title: 'Sin ubicación',
      panelKey: 'residual-delitos',
      keywords: ['residual', 'sin ubicacion'],
    },
  ])
  add('panel', '/territorio/delitos', 'Delitos', [
    {
      title: 'Mapa de delitos',
      panelKey: 'mapa-delitos',
      keywords: ['coropleta', 'mapa'],
    },
    {
      title: 'Ranking de delitos',
      panelKey: 'ranking-delitos',
      keywords: ['ranking'],
    },
    {
      title: 'Serie de la unidad',
      panelKey: 'serie-delitos',
      keywords: ['serie', 'historial'],
    },
  ])

  add('panel', '/datos', 'Datos', ['Catálogo'])

  return entries
}

function datasets(): SearchEntry[] {
  return DATASETS.map((dataset) => ({
    id: `dataset:${dataset.id}`,
    kind: 'dataset' as const,
    title: dataset.name,
    section: dataset.category,
    path: `/datos/${dataset.id}`,
    datasetId: dataset.id,
    keywords: [dataset.id.replaceAll('-', ' '), dataset.description],
  }))
}

function assertUnique(entries: SearchEntry[]) {
  const seen = new Set<string>()
  for (const entry of entries) {
    const key = entry.panelKey
      ? `${entry.path}#${entry.panelKey}`
      : `${entry.kind}:${entry.path}`
    if (seen.has(key)) {
      throw new Error(`Duplicate search target ${key} (${entry.title})`)
    }
    seen.add(key)
  }
}

export const SEARCH_INDEX: SearchEntry[] = [
  ...pagesFromNav(),
  ...registerBlocks(),
  ...datasets(),
]

assertUnique(SEARCH_INDEX)

export function hrefFor(entry: SearchEntry): { href: string; resetScroll: boolean } {
  if (!entry.panelKey) return { href: entry.path, resetScroll: true }
  return {
    href: `${entry.path}?panel=${encodeURIComponent(entry.panelKey)}`,
    resetScroll: false,
  }
}
