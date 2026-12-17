import type { ReactNode } from 'react'
import { slugifyPanelKey } from '@/lib/panel-key'

/**
 * Marks a page tree for embed key resolution. Keys are stable: explicit
 * `panelKey` or slug(title). Duplicate titles on one page need distinct
 * `panelKey` props.
 */
export function PanelKeyProvider({ children }: { children: ReactNode }) {
  return children
}

/**
 * Resolve a stable panel key: explicit prop wins; otherwise slugify(title).
 * Duplicate titles on the same page need distinct `panelKey` props.
 */
export function useResolvedPanelKey(
  explicitKey: string | undefined,
  title: string,
): string {
  return explicitKey ?? slugifyPanelKey(title)
}
