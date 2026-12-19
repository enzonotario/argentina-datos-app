import { SectionSubNav } from '@/components/layout/SectionSubNav'
import { GOBIERNO_NAV } from '@/features/gobierno/gobierno-nav'

export function GobiernoSubnav() {
  return <SectionSubNav links={GOBIERNO_NAV} ariaLabel="Gobierno" variant="bordered" />
}
