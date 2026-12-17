/**
 * Post-build prerender: writes one static HTML file per route into `dist/`
 * (`dist/<route>.html`) with route-specific <title> and meta tags.
 *
 * Routes come from the search index (pages from the nav + one page per
 * dataset), so new pages/datasets are picked up automatically. Data is still
 * fetched client-side from the live API; only the document shell is static.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(rootDir, 'dist')
const SITE_NAME = 'ArgentinaDatos Terminal'
const DEFAULT_DESCRIPTION =
  'Terminal de datos públicos de Argentina: economía, mercados, gobierno, sociedad y territorio.'

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function renderShell(template, { title, description }) {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME
  const meta = [
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeHtml(fullTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:card" content="summary" />`,
  ].join('\n    ')

  return template
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(fullTitle)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtml(description)}" />`,
    )
    .replace('</head>', `    ${meta}\n  </head>`)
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
        description,
      })
    }
    if (!routes.has('/')) routes.set('/', { title: '', description: DEFAULT_DESCRIPTION })
    return routes
  } finally {
    await server.close()
  }
}

const template = await readFile(path.join(distDir, 'index.html'), 'utf8')
const routes = await loadRoutes()

for (const [route, meta] of routes) {
  const html = renderShell(template, meta)
  const target =
    route === '/'
      ? path.join(distDir, 'index.html')
      : // `<route>.html` (not `<route>/index.html`) so Pages serves `/route`
        // without a trailing-slash redirect.
        path.join(distDir, `${route.replace(/^\//, '')}.html`)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, html)
}

console.log(`prerender: wrote ${routes.size} route shells`)
