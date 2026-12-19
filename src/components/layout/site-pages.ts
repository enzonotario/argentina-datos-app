import { APP_NAV_ITEMS } from './app-nav.ts'
import { ECONOMIA_NAV } from '../../features/economia/economia-nav.ts'
import { GOBIERNO_NAV } from '../../features/gobierno/gobierno-nav.ts'
import { SOCIEDAD_NAV } from '../../features/sociedad/sociedad-nav.ts'
import { TERRITORIO_NAV } from '../../features/territorio/territorio-nav.ts'

export interface SiteNavLink {
  to: string
  label: string
  exact?: boolean
}

export interface SiteSection {
  label: string
  path: string
  pages: readonly SiteNavLink[]
}

export interface SitePage {
  path: string
  section: string
  title: string
}

const SECTION_NAV_BY_ROOT: Record<string, readonly SiteNavLink[]> = {
  '/economia': ECONOMIA_NAV,
  '/gobierno': GOBIERNO_NAV,
  '/sociedad': SOCIEDAD_NAV,
  '/territorio': TERRITORIO_NAV,
}

/** Header sections with their subpages, sourced from the existing nav configs. */
export const SITE_SECTIONS: readonly SiteSection[] = APP_NAV_ITEMS.map((item) => {
  const links = SECTION_NAV_BY_ROOT[item.to]
  if (!links) {
    return {
      label: item.label,
      path: item.to,
      pages: [{ to: item.to, label: item.label, exact: true }],
    }
  }
  return { label: item.label, path: item.to, pages: links }
})

function flattenSitePages(): SitePage[] {
  const pages: SitePage[] = []
  for (const section of SITE_SECTIONS) {
    for (const page of section.pages) {
      pages.push({
        path: page.to,
        section: section.label,
        title: page.label,
      })
    }
  }
  return pages
}

/** Flat reading order: Overview, then each section dashboard and its subpages, Datos last. */
export const SITE_PAGES: readonly SitePage[] = flattenSitePages()

export function normalizePathname(pathname: string): string {
  if (pathname.length > 1) return pathname.replace(/\/+$/, '')
  return pathname || '/'
}

export function isNavLinkActive(
  pathname: string,
  link: Pick<SiteNavLink, 'to' | 'exact'>,
): boolean {
  const path = normalizePathname(pathname)
  if (link.exact || link.to === '/') return path === link.to
  return path === link.to || path.startsWith(`${link.to}/`)
}

export function pageByPath(pathname: string): SitePage | undefined {
  const path = normalizePathname(pathname)
  return SITE_PAGES.find((page) => page.path === path)
}

export function neighborsForPath(pathname: string): {
  current: SitePage
  prev?: SitePage
  next?: SitePage
} | null {
  const path = normalizePathname(pathname)
  const index = SITE_PAGES.findIndex((page) => page.path === path)
  if (index < 0) return null
  return {
    current: SITE_PAGES[index],
    prev: SITE_PAGES[index - 1],
    next: SITE_PAGES[index + 1],
  }
}

export function formatPageCrumb(page: SitePage): string {
  if (page.section === page.title) return page.title
  return `${page.section} › ${page.title}`
}
