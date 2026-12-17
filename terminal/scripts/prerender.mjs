/**
 * Post-build prerender. For every route it writes:
 * - `dist/<route>.html`: the app shell with route-specific <title> and meta tags.
 * - `dist/og/<route>.png`: a 1200×630 Open Graph image rendered with Takumi.
 *
 * Routes come from the search index (pages from the nav + one page per
 * dataset), so new pages/datasets are picked up automatically. Data is still
 * fetched client-side from the live API; only the document shell is static.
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
const SITE_URL = (process.env.SITE_URL ?? 'https://terminal.argentinadatos.com').replace(
  /\/+$/,
  '',
)
const SITE_NAME = 'ArgentinaDatos Terminal'
const DEFAULT_DESCRIPTION =
  'Terminal de datos públicos de Argentina: economía, mercados, gobierno, sociedad y territorio.'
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

function renderShell(template, route, { title, description }) {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME
  const pageUrl = `${SITE_URL}${route === '/' ? '/' : route}`
  const imageUrl = `${SITE_URL}/og/${routeSlug(route)}.png`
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

function ogMarkup(route, { title, section, description }) {
  const top = route.split('/')[1] ?? ''
  const accent = SECTION_ACCENT[top] ?? SECTION_ACCENT['']
  const heading = title || 'Datos públicos de Argentina'
  const kicker = title ? section : 'Economía · Mercados · Gobierno · Sociedad · Territorio'
  const host = SITE_URL.replace(/^https?:\/\//, '')
  const headingSize = heading.length > 42 ? 58 : heading.length > 24 ? 72 : 88

  return `
<div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:64px 72px;background:#0b0f14;color:#e6edf3;font-family:'IBM Plex Sans';border-left:12px solid ${accent}">
  <div style="display:flex;align-items:center;gap:16px;font-family:'IBM Plex Mono';font-size:26px;letter-spacing:4px;text-transform:uppercase;color:#8b98a5">
    <div style="width:16px;height:16px;border-radius:9999px;background:${accent}"></div>
    <span style="color:#e6edf3;font-weight:600">ArgentinaDatos</span>
    <span style="color:${accent};font-weight:600">Terminal</span>
  </div>
  <div style="display:flex;flex-direction:column;gap:20px">
    <div style="font-family:'IBM Plex Mono';font-size:28px;letter-spacing:3px;text-transform:uppercase;color:${accent}">${escapeHtml(kicker)}</div>
    <div style="font-size:${headingSize}px;font-weight:600;line-height:1.05;color:#f8fafc">${escapeHtml(heading)}</div>
    <div style="font-size:28px;line-height:1.35;color:#9aa7b4;max-width:1000px;line-clamp:2">${escapeHtml(description)}</div>
  </div>
  <div style="display:flex;justify-content:space-between;align-items:center;font-family:'IBM Plex Mono';font-size:24px;color:#8b98a5;border-top:1px solid #1f2933;padding-top:24px">
    <span>${escapeHtml(host)}</span>
    <span>Datos abiertos · API ArgentinaDatos</span>
  </div>
</div>`
}

async function loadFonts() {
  const file = (pkg, name) =>
    readFile(path.join(rootDir, 'node_modules/@fontsource', pkg, 'files', name))
  const [sans400, sans600, mono400, mono600] = await Promise.all([
    file('ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff2'),
    file('ibm-plex-sans', 'ibm-plex-sans-latin-600-normal.woff2'),
    file('ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2'),
    file('ibm-plex-mono', 'ibm-plex-mono-latin-600-normal.woff2'),
  ])
  return [
    { name: 'IBM Plex Sans', weight: 400, data: sans400 },
    { name: 'IBM Plex Sans', weight: 600, data: sans600 },
    { name: 'IBM Plex Mono', weight: 400, data: mono400 },
    { name: 'IBM Plex Mono', weight: 600, data: mono600 },
  ]
}

async function loadRoutes() {
  const server = await createServer({
    root: rootDir,
    configFile: path.join(rootDir, 'vite.config.ts'),
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: 'custom',
    logLevel: 'error',
  })
  try {
    const { SEARCH_INDEX } = await server.ssrLoadModule(
      '/src/features/search/search-index.ts',
    )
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
  } finally {
    await server.close()
  }
}

const template = await readFile(path.join(distDir, 'index.html'), 'utf8')
const [routes, fonts] = await Promise.all([loadRoutes(), loadFonts()])

for (const [route, meta] of routes) {
  const htmlTarget =
    route === '/'
      ? path.join(distDir, 'index.html')
      : // `<route>.html` (not `<route>/index.html`) so `/route` is served
        // without a trailing-slash redirect.
        path.join(distDir, `${route.replace(/^\//, '')}.html`)
  await mkdir(path.dirname(htmlTarget), { recursive: true })
  await writeFile(htmlTarget, renderShell(template, route, meta))

  const png = await render(ogMarkup(route, meta), {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    format: 'png',
    fonts,
  })
  const ogTarget = path.join(distDir, 'og', `${routeSlug(route)}.png`)
  await mkdir(path.dirname(ogTarget), { recursive: true })
  await writeFile(ogTarget, png)
}

console.log(`prerender: wrote ${routes.size} route shells and OG images`)
