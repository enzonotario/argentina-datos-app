import { SectionSubNav } from '@/components/layout/SectionSubNav'
import { SOCIEDAD_NAV } from '@/features/sociedad/sociedad-nav'

export function SociedadSubNav() {
  return <SectionSubNav links={SOCIEDAD_NAV} ariaLabel="Sociedad" />
}
