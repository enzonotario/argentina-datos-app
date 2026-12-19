/**
 * Shared "Mapa de …" explorer.
 *
 * Add a new map page:
 * 1. Create a feature page and a route under the matching section.
 * 2. Load values with the page's hooks; keep filters in local state.
 * 3. Render `<MapExplorerLayout>` and fill only the slots you need:
 *    - `header`: title, subtitle, optional subnav
 *    - `controls`: `<MapControls>` with `MapSelect`, `MapYearSlider`,
 *      `MapSegmentedToggle`, `MapControlField`
 *    - `summary`: one or more `<MapKpi>` cards
 *    - `aside`: `<DashboardPanel>` + `<MapRanking>` (top N + "Ver todos")
 *    - `map`: `<DashboardPanel panelKey="…">` wrapping `<ChoroplethMap>`
 *      (`level`, `palette`/`scale`, `showLabels`, `height="fill"`)
 *    - `footer`: `<MapLegendNote>` with sources
 *    - `detail`: `<MapUnitDetailSheet>` (or a thin wrapper) with KPI/chart slots
 * 4. Use `useMapSelection()` so map clicks and ranking rows share `selectedId`.
 * 5. Keep a stable `panelKey` on every embeddable panel or KPI card.
 * 6. Register the page in embed loaders, search, OG specs, and nav if needed.
 *
 * Filter URL sync is omitted: the root route currently keeps only `?panel=`.
 */
export { MapExplorerLayout } from './MapExplorerLayout'
export type { MapExplorerLayoutProps } from './MapExplorerLayout'
export {
  MapControlField,
  MapControls,
  MapSegmentedToggle,
  MapSelect,
  MapYearSlider,
  mapSelectClassName,
} from './MapControls'
export { MapKpi } from './MapKpi'
export { MapLegendNote } from './MapLegendNote'
export { MapRanking, MapRankingFooter } from './MapRanking'
export type { MapRankingRow } from './MapRanking'
export { MapDetailKpi, MapDetailKpiGrid, MapUnitDetailSheet } from './MapUnitDetailSheet'
export { useMapIsMobile } from './use-map-is-mobile'
export { useMapSelection } from './use-map-selection'
export type { MapSelection } from './use-map-selection'
