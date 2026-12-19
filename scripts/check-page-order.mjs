/**
 * Sanity check for flattened site page order used by prev/next links.
 * Run: node --experimental-strip-types --no-warnings scripts/check-page-order.mjs
 */
import { SITE_PAGES, neighborsForPath } from '../src/components/layout/site-pages.ts'

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

const paths = SITE_PAGES.map((page) => page.path)
const unique = new Set(paths)
assert(
  unique.size === paths.length,
  `duplicate paths in flattened order: ${paths.join(', ')}`,
)

assert(paths[0] === '/', `expected first page to be /, got ${paths[0]}`)
assert(paths.at(-1) === '/datos', `expected last page to be /datos, got ${paths.at(-1)}`)

const inflacion = neighborsForPath('/economia/inflacion')
assert(inflacion, 'inflacion page missing from flattened order')
assert(
  inflacion.prev?.path === '/economia',
  `expected /economia/inflacion prev /economia, got ${inflacion.prev?.path}`,
)
assert(
  inflacion.next?.path === '/economia/rem',
  `expected /economia/inflacion next /economia/rem, got ${inflacion.next?.path}`,
)

const first = neighborsForPath('/')
assert(first && !first.prev && first.next, 'overview should only have a next page')

const last = neighborsForPath('/datos')
assert(last && last.prev && !last.next, 'datos should only have a previous page')

assert(neighborsForPath('/embed') == null, 'embed path should be outside nav order')
assert(
  neighborsForPath('/datos/dolares') == null,
  'dataset detail should be outside nav order',
)

console.log(`ok ${SITE_PAGES.length} pages in reading order`)
