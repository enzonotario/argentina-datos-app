import { SectionSubNav } from '@/components/layout/SectionSubNav'
import { ECONOMIA_NAV } from '@/features/economia/economia-nav'

export function EconomiaSubNav() {
  return <SectionSubNav links={ECONOMIA_NAV} ariaLabel="Economía" />
}
