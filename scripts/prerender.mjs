/**
 * Post-build prerender. For every route it writes:
 * - `dist/<route>.html`: the app shell with route-specific <title> and meta tags.
 * - `dist/og/<buildId>/<route>.png`: a 1200×630 Open Graph image rendered with Takumi.
 *
 * Routes come from the search index (pages from the nav + one page per
 * dataset). OG cards reuse app services via Vite `ssrLoadModule` (memoized,
 * soft-fail). If a data fetch fails, the image falls back to the text-only layout.
 *
 * `SITE_URL` (env) sets the absolute origin used in og:image / og:url.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { render } from 'takumi-js'
import { createServer } from 'vite'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(rootDir, 'dist')
/** Changes on every build; appended to OG image URLs. */
const BUILD_ID = Date.now().toString(36)
const SITE_URL = (process.env.SITE_URL ?? 'https://dashboard.argentinadatos.com').replace(
  /\/+$/,
  '',
)
const SITE_NAME = 'ArgentinaDatos Dashboard'
const DEFAULT_DESCRIPTION =
  'Dashboard de datos públicos de Argentina: economía, mercados, gobierno, sociedad y territorio.'
const OG_WIDTH = 1200
const OG_HEIGHT = 630

/** Accent per top-level section (matches the dashboard section tones). */
const SECTION_ACCENT = {
  economia: '#3b82f6',
  gobierno: '#a855f7',
  sociedad: '#f59e0b',
  territorio: '#14b8a6',
  datos: '#64748b',
  '': '#22c55e',
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function routeSlug(route) {
  return route === '/' ? 'index' : route.replace(/^\//, '')
}

function sectionAccent(route) {
  const top = route.split('/')[1] ?? ''
  return SECTION_ACCENT[top] ?? SECTION_ACCENT['']
}

function renderShell(template, route, { title, description }) {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME
  const pageUrl = `${SITE_URL}${route === '/' ? '/' : route}`
  // Versioned path per build: the CDN ignores query strings, and social
  // networks cache images by URL.
  const imageUrl = `${SITE_URL}/og/${BUILD_ID}/${routeSlug(route)}.png`
  const meta = [
    `<link rel="canonical" href="${escapeHtml(pageUrl)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="es_AR" />`,
    `<meta property="og:url" content="${escapeHtml(pageUrl)}" />`,
    `<meta property="og:title" content="${escapeHtml(fullTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    `<meta property="og:image:width" content="${OG_WIDTH}" />`,
    `<meta property="og:image:height" content="${OG_HEIGHT}" />`,
    `<meta property="og:image:alt" content="${escapeHtml(fullTitle)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(fullTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
  ].join('\n    ')

  return template
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(fullTitle)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtml(description)}" />`,
    )
    .replace('</head>', `    ${meta}\n  </head>`)
}

async function loadFonts() {
  const file = (pkg, name) =>
    readFile(path.join(rootDir, 'node_modules/@fontsource', pkg, 'files', name))
  const [sans400, sans600, sans700, mono400, mono600] = await Promise.all([
    file('ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff2'),
    file('ibm-plex-sans', 'ibm-plex-sans-latin-600-normal.woff2'),
    file('ibm-plex-sans', 'ibm-plex-sans-latin-700-normal.woff2'),
    file('ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2'),
    file('ibm-plex-mono', 'ibm-plex-mono-latin-600-normal.woff2'),
  ])
  return [
    { name: 'IBM Plex Sans', weight: 400, data: sans400 },
    { name: 'IBM Plex Sans', weight: 600, data: sans600 },
    { name: 'IBM Plex Sans', weight: 700, data: sans700 },
    { name: 'IBM Plex Mono', weight: 400, data: mono400 },
    { name: 'IBM Plex Mono', weight: 600, data: mono600 },
  ]
}

async function mapPool(items, limit, fn) {
  const pending = [...items]
  const workers = Array.from({ length: Math.min(limit, pending.length) }, async () => {
    while (pending.length) {
      const item = pending.shift()
      if (item === undefined) return
      await fn(item)
    }
  })
  await Promise.all(workers)
}

async function createSsrServer() {
  return createServer({
    root: rootDir,
    configFile: path.join(rootDir, 'vite.config.ts'),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    logLevel: 'error',
  })
}

async function loadRoutes(server) {
  const { SEARCH_INDEX } = await server.ssrLoadModule('/src/features/search/search-index.ts')
  const routes = new Map()
  for (const entry of SEARCH_INDEX) {
    if (entry.kind !== 'page' && entry.kind !== 'dataset') continue
    if (routes.has(entry.path)) continue
    const description =
      entry.kind === 'dataset'
        ? (entry.keywords.at(-1) ?? DEFAULT_DESCRIPTION)
        : `${entry.title} · ${entry.section}. ${DEFAULT_DESCRIPTION}`
    routes.set(entry.path, {
      title: entry.path === '/' ? '' : entry.title,
      section: entry.section,
      description: entry.path === '/' ? DEFAULT_DESCRIPTION : description,
    })
  }
  if (!routes.has('/')) {
    routes.set('/', { title: '', section: '', description: DEFAULT_DESCRIPTION })
  }
  return routes
}

const startedAt = Date.now()
const template = await readFile(path.join(distDir, 'index.html'), 'utf8')
const fonts = await loadFonts()

const server = await createSsrServer()
try {
  const { formatOgBuildDate, renderOgMarkup, resolveOgForRoute, warmSharedOgData } =
    await server.ssrLoadModule('/src/features/og/index.ts')

  const routes = await loadRoutes(server)
  const buildDateLabel = formatOgBuildDate()

  console.log(`prerender: warming shared OG data…`)
  await warmSharedOgData()

  const kindCounts = {
    ranking: 0,
    series: 0,
    multiSeries: 0,
    map: 0,
    tiles: 0,
    text: 0,
  }

  for (const [route, meta] of routes) {
    const htmlTarget =
      route === '/'
        ? path.join(distDir, 'index.html')
        : // `<route>.html` (not `<route>/index.html`) so `/route` is served
          // without a trailing-slash redirect.
          path.join(distDir, `${route.replace(/^\//, '')}.html`)
    await mkdir(path.dirname(htmlTarget), { recursive: true })
    await writeFile(htmlTarget, renderShell(template, route, meta))
  }

  await mapPool([...routes.entries()], 4, async ([route, meta]) => {
    let resolved = { specKind: 'text', card: { kind: 'text' } }
    try {
      resolved = await resolveOgForRoute(route)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.warn(`[og] route ${route}: ${message}`)
    }
    const kind = resolved.card?.kind ?? 'text'
    if (kindCounts[kind] != null) kindCounts[kind] += 1
    else kindCounts.text += 1

    const markup = renderOgMarkup(meta, resolved.card ?? { kind: 'text' }, {
      siteUrl: SITE_URL,
      accent: sectionAccent(route),
      buildDateLabel,
    })
    const png = await render(markup, {
      width: OG_WIDTH,
      height: OG_HEIGHT,
      format: 'png',
      fonts,
    })
    const ogTarget = path.join(distDir, 'og', BUILD_ID, `${routeSlug(route)}.png`)
    await mkdir(path.dirname(ogTarget), { recursive: true })
    await writeFile(ogTarget, png)
  })

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1)
  const kindSummary = Object.entries(kindCounts)
    .map(([kind, count]) => `${count} ${kind}`)
    .join(', ')
  console.log(
    `prerender: wrote ${routes.size} route shells and OG images (${kindSummary}) in ${elapsedSec}s`,
  )
} finally {
  await server.close()
}
