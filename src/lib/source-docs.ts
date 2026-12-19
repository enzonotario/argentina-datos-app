/**
 * Map raw data/API URLs to human documentation pages for source badges.
 * Fetch endpoints stay raw in services; only badge/docs hrefs use this.
 */

const ARGENTINA_DATOS_DOCS = 'https://argentinadatos.com/docs/'
const ARGENTINA_DATOS_OPS = 'https://argentinadatos.com/docs/operations/'
const DOLARAPI_DOCS = 'https://dolarapi.com/docs/'
const DOLARAPI_DOLARES_DOCS =
  'https://dolarapi.com/docs/argentina/operations/get-dolares'
const SERIES_API_DOCS = 'https://datosgobar.github.io/series-tiempo-ar-api/'
const SERIES_EXPLORER = 'https://datos.gob.ar/series'
const GEOREF_DOCS = 'https://datosgobar.github.io/georef-ar-api/'
const BCRA_API_CATALOG =
  'https://www.bcra.gob.ar/BCRAyVos/catalogo-de-APIs-Banco-Central.asp'

/**
 * OpenAPI get operationIds for ArgentinaDatos paths the dashboard uses
 * (plus close siblings). Templated segments use `:param` placeholders.
 * Source: esjs-argentina-datos-api docs/public/openapi.json
 */
const ARGENTINA_DATOS_ROUTES: Array<{ match: RegExp; operationId: string }> = [
  { match: /^\/v1\/cotizaciones\/dolares\/[^/]+\/[^/]+\/?$/, operationId: 'get-cotizaciones-dolares-casa-fecha' },
  { match: /^\/v1\/cotizaciones\/dolares\/[^/]+\/?$/, operationId: 'get-cotizaciones-dolares-casa' },
  { match: /^\/v1\/cotizaciones\/dolares\/?$/, operationId: 'get-cotizaciones-dolares' },
  { match: /^\/v1\/cotizaciones\/[^/]+\/?$/, operationId: 'get-cotizaciones-moneda' },
  { match: /^\/v1\/cotizaciones\/?$/, operationId: 'get-cotizaciones' },
  { match: /^\/v1\/finanzas\/indices\/inflacionInteranual\/?$/, operationId: 'get-finanzas-indices-inflacion-interanual' },
  { match: /^\/v1\/finanzas\/indices\/inflacion\/?$/, operationId: 'get-finanzas-indices-inflacion' },
  { match: /^\/v1\/finanzas\/indices\/riesgo-pais\/actual\/?$/, operationId: 'get-finanzas-indices-riesgo-pais-actual' },
  { match: /^\/v1\/finanzas\/indices\/riesgo-pais\/ultimo\/?$/, operationId: 'get-finanzas-indices-riesgo-pais-ultimo' },
  { match: /^\/v1\/finanzas\/indices\/riesgo-pais\/?$/, operationId: 'get-finanzas-indices-riesgo-pais' },
  { match: /^\/v1\/finanzas\/indices\/uva\/?$/, operationId: 'get-finanzas-indices-uva' },
  { match: /^\/v1\/finanzas\/indices\/cer\/?$/, operationId: 'get-finanzas-indices-cer' },
  { match: /^\/v1\/finanzas\/provincias\/ejecucion\/series\/[^/]+\/?$/, operationId: 'get-finanzas-provincias-ejecucion-series-id' },
  { match: /^\/v1\/finanzas\/provincias\/ejecucion\/\d{4}\/?$/, operationId: 'get-finanzas-provincias-ejecucion-anio' },
  { match: /^\/v1\/finanzas\/provincias\/ejecucion\/?$/, operationId: 'get-finanzas-provincias-ejecucion' },
  { match: /^\/v1\/finanzas\/presupuesto\/provincias\/series\/[^/]+\/?$/, operationId: 'get-finanzas-presupuesto-provincias-series-id' },
  { match: /^\/v1\/finanzas\/presupuesto\/provincias\/\d{4}\/?$/, operationId: 'get-finanzas-presupuesto-provincias-anio' },
  { match: /^\/v1\/finanzas\/presupuesto\/provincias\/?$/, operationId: 'get-finanzas-presupuesto-provincias' },
  { match: /^\/v1\/finanzas\/presupuesto\/finalidad\/?$/, operationId: 'get-finanzas-presupuesto-finalidad' },
  { match: /^\/v1\/finanzas\/presupuesto\/ejecucion\/?$/, operationId: 'get-finanzas-presupuesto-ejecucion' },
  { match: /^\/v1\/finanzas\/bonos-cer\/?$/, operationId: 'get-finanzas-bonos-cer' },
  { match: /^\/v1\/finanzas\/creditos\/hipotecariosUva\/?$/, operationId: 'get-finanzas-creditos-hipotecarios-uva' },
  { match: /^\/v1\/finanzas\/tasas\/plazoFijo\/?$/, operationId: 'get-finanzas-tasas-plazo-fijo' },
  { match: /^\/v1\/finanzas\/tasas\/plazoFijoUsd\/?$/, operationId: 'get-finanzas-tasas-plazo-fijo-usd' },
  { match: /^\/v1\/finanzas\/rendimientos\/[^/]+\/?$/, operationId: 'get-finanzas-rendimientos-entidad' },
  { match: /^\/v1\/finanzas\/rendimientos\/?$/, operationId: 'get-finanzas-rendimientos' },
  { match: /^\/v1\/finanzas\/cuentas-remuneradas-usd\/?$/, operationId: 'get-finanzas-cuentas-remuneradas-usd' },
  { match: /^\/v1\/finanzas\/fci\/comparatasas\/?$/, operationId: 'get-finanzas-fci-comparatasas' },
  { match: /^\/v1\/finanzas\/fci\/mercadoDinero\/[^/]+\/?$/, operationId: 'get-finanzas-fci-mercado-dinero-fecha' },
  { match: /^\/v1\/finanzas\/fci\/otros\/[^/]+\/?$/, operationId: 'get-finanzas-fci-otros-fecha' },
  { match: /^\/v1\/finanzas\/fci\/fondos\/[^/]+\/historico\/?$/, operationId: 'get-finanzas-fci-fondos-nombre-historico' },
  { match: /^\/v1\/finanzas\/fci\/fondos\/[^/]+\/?$/, operationId: 'get-finanzas-fci-fondos-nombre' },
  { match: /^\/v1\/finanzas\/fci\/fondos\/?$/, operationId: 'get-finanzas-fci-fondos' },
  { match: /^\/v1\/diputados\/diputados\/?$/, operationId: 'get-diputados-diputados' },
  { match: /^\/v1\/diputados\/actas\/\d{4}\/?$/, operationId: 'get-diputados-actas-año' },
  { match: /^\/v1\/diputados\/actas\/?$/, operationId: 'get-diputados-actas' },
  { match: /^\/v1\/senado\/senadores\/?$/, operationId: 'get-senado-senadores' },
  { match: /^\/v1\/senado\/bloques\/[^/]+\/?$/, operationId: 'get-senado-bloques-id' },
  { match: /^\/v1\/senado\/bloques\/?$/, operationId: 'get-senado-bloques' },
  { match: /^\/v1\/senado\/actas\/\d{4}\/?$/, operationId: 'get-senado-actas-año' },
  { match: /^\/v1\/senado\/actas\/?$/, operationId: 'get-senado-actas' },
  { match: /^\/v1\/presidentes\/?$/, operationId: 'get-presidentes' },
  { match: /^\/v1\/eventos\/presidenciales\/?$/, operationId: 'get-eventos-presidenciales' },
  { match: /^\/v1\/feriados-bancarios\/\d{4}\/?$/, operationId: 'get-feriados-bancarios' },
  { match: /^\/v1\/feriados\/\d{4}\/?$/, operationId: 'get-feriados' },
  { match: /^\/v1\/finanzas\/rem\/ultimo\/?$/, operationId: 'get-finanzas-rem-ultimo' },
  { match: /^\/v1\/finanzas\/rem\/\d{4}\/\d{2}\/?$/, operationId: 'get-finanzas-rem-anio-mes' },
  { match: /^\/v1\/finanzas\/rem\/?$/, operationId: 'get-finanzas-rem' },
  { match: /^\/v1\/finanzas\/tasas\/plazoFijoUvaPagoPeriodico\/?$/, operationId: 'get-finanzas-tasas-plazo-fijo-uva-pago-periodico' },
  { match: /^\/v1\/finanzas\/tasas\/plazoFijoPrecancelable\/?$/, operationId: 'get-finanzas-tasas-plazo-fijo-precancelable' },
  { match: /^\/v1\/finanzas\/cauciones\/ars\/?$/, operationId: 'get-finanzas-cauciones-ars' },
  { match: /^\/v1\/finanzas\/cauciones\/usd\/?$/, operationId: 'get-finanzas-cauciones-usd' },
  { match: /^\/v1\/finanzas\/creditos\/prestamosPersonales\/?$/, operationId: 'get-finanzas-creditos-prestamos-personales' },
  { match: /^\/v1\/finanzas\/creditos\/prestamosPersonalesBcra\/?$/, operationId: 'get-finanzas-creditos-prestamos-personales-bcra' },
  { match: /^\/v1\/finanzas\/criptopesos\/?$/, operationId: 'get-finanzas-criptopesos' },
  { match: /^\/v1\/finanzas\/remesas\/?$/, operationId: 'get-finanzas-remesas' },
  { match: /^\/v1\/finanzas\/fci\/rentaVariable\/[^/]+\/?$/, operationId: 'get-finanzas-fci-renta-variable-fecha' },
  { match: /^\/v1\/finanzas\/fci\/rentaFija\/[^/]+\/?$/, operationId: 'get-finanzas-fci-renta-fija-fecha' },
  { match: /^\/v1\/finanzas\/fci\/rentaMixta\/[^/]+\/?$/, operationId: 'get-finanzas-fci-renta-mixta-fecha' },
  { match: /^\/v1\/finanzas\/fci\/retornoTotal\/[^/]+\/?$/, operationId: 'get-finanzas-fci-retorno-total-fecha' },
  { match: /^\/v1\/finanzas\/fci\/mercado\/historico\/?$/, operationId: 'get-finanzas-fci-mercado-historico' },
  { match: /^\/v1\/finanzas\/brokers\/comisiones\/?$/, operationId: 'get-finanzas-brokers-comisiones' },
  { match: /^\/v1\/finanzas\/cobros\/comisiones\/?$/, operationId: 'get-finanzas-cobros-comisiones' },
  { match: /^\/v1\/finanzas\/fal\/?$/, operationId: 'get-finanzas-fal' },
  { match: /^\/v1\/finanzas\/mcp\/?$/, operationId: 'get-finanzas-mcp' },
  { match: /^\/v1\/politica\/indices\/confianza-gobierno\/ultimo\/?$/, operationId: 'get-politica-indices-confianza-gobierno-ultimo' },
  { match: /^\/v1\/politica\/indices\/confianza-gobierno\/?$/, operationId: 'get-politica-indices-confianza-gobierno' },
  { match: /^\/v1\/geo\/provincias\/?$/, operationId: 'get-geo-provincias' },
  { match: /^\/v1\/geo\/departamentos\/indice\/?$/, operationId: 'get-geo-departamentos-indice' },
  { match: /^\/v1\/geo\/departamentos\/?$/, operationId: 'get-geo-departamentos' },
  { match: /^\/v1\/geo\/poblacion\/departamentos\/\d{4}\/?$/, operationId: 'get-geo-poblacion-departamentos-anio' },
  { match: /^\/v1\/geo\/poblacion\/departamentos\/?$/, operationId: 'get-geo-poblacion-departamentos' },
  { match: /^\/v1\/seguridad\/delitos\/tipos\/?$/, operationId: 'get-seguridad-delitos-tipos' },
  { match: /^\/v1\/seguridad\/delitos\/departamentos\/\d{4}\/?$/, operationId: 'get-seguridad-delitos-departamentos-anio' },
  { match: /^\/v1\/seguridad\/delitos\/departamentos\/?$/, operationId: 'get-seguridad-delitos-departamentos' },
  { match: /^\/v1\/seguridad\/delitos\/provincias\/\d{4}\/?$/, operationId: 'get-seguridad-delitos-provincias-anio' },
  { match: /^\/v1\/seguridad\/delitos\/provincias\/?$/, operationId: 'get-seguridad-delitos-provincias' },
]

function argentinaDatosDocsUrl(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || pathname
  for (const route of ARGENTINA_DATOS_ROUTES) {
    if (route.match.test(path) || route.match.test(`${path}/`)) {
      return `${ARGENTINA_DATOS_OPS}${encodeURIComponent(route.operationId)}`
    }
  }
  return ARGENTINA_DATOS_DOCS
}

function firstSeriesId(searchParams: URLSearchParams): string | null {
  const raw = searchParams.get('ids')
  if (!raw) return null
  const first = raw.split(',')[0]?.trim()
  return first || null
}

function seriesDocsUrl(url: URL): string {
  const id = firstSeriesId(url.searchParams)
  if (id) {
    return `${SERIES_EXPLORER}?ids=${encodeURIComponent(id)}`
  }
  return SERIES_API_DOCS
}

function dolarApiDocsUrl(pathname: string): string {
  const path = pathname.replace(/\/+$/, '')
  if (
    path === '/v1/dolares' ||
    /^\/v1\/dolares\/[^/]+$/.test(path)
  ) {
    return DOLARAPI_DOLARES_DOCS
  }
  return DOLARAPI_DOCS
}

/**
 * Convert a source/API URL to the best human documentation page.
 * Unknown or non-API URLs are returned unchanged (INDEC, homepages, etc.).
 */
export function toDocsUrl(url: string): string {
  const trimmed = url.trim()
  if (!trimmed) return trimmed

  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return trimmed
  }

  const host = parsed.hostname.toLowerCase()
  const path = parsed.pathname

  if (host === 'api.argentinadatos.com') {
    return argentinaDatosDocsUrl(path)
  }

  if (host === 'dolarapi.com' || host === 'www.dolarapi.com') {
    return dolarApiDocsUrl(path)
  }

  if (
    (host === 'apis.datos.gob.ar' || host === 'infra.datos.gob.ar') &&
    path.includes('/georef')
  ) {
    return GEOREF_DOCS
  }

  if (
    host === 'apis.datos.gob.ar' &&
    (path.includes('/series/') || path.endsWith('/series') || path.includes('/series/api'))
  ) {
    return seriesDocsUrl(parsed)
  }

  if (host === 'api.bcra.gob.ar') {
    return BCRA_API_CATALOG
  }

  if (host === 'api.comparadolar.ar' || host === 'comparadolar.ar') {
    return 'https://comparadolar.ar/docs/'
  }

  if (host === 'data912.com' || host === 'www.data912.com') {
    return 'https://data912.com/docs'
  }

  return trimmed
}
