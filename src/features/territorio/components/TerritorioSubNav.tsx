import { SectionSubNav } from '@/components/layout/SectionSubNav'
import { TERRITORIO_NAV } from '@/features/territorio/territorio-nav'

export function TerritorioSubNav() {
  return <SectionSubNav links={TERRITORIO_NAV} ariaLabel="Territorio" />
}
