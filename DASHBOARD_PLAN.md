# ArgentinaDatos Dashboard — PLAN

New experimental app living in `dashboard/` (React + Vite). The existing Observable Framework site at the repo root stays untouched.

## Goal

`app.argentinadatos.com`: an interactive dashboard for Argentine public data. Multiple panels, compact tables, indicators, historical charts and comparisons on one screen. Not a dataset catalog, not a generic card dashboard.

- Centralize Argentine public information (economic, political, social).
- Historical + current data, clear original sources, downloadable.
- Prefer ArgentinaDatos API (`https://api.argentinadatos.com/v1/...`). Secondary sources: INDEC, BCRA, datos.gob.ar series API (`https://apis.datos.gob.ar/series/api/series/?ids=...`), etc.

## Stack

- React, TypeScript (strict), Vite, pnpm.
- shadcn/ui (Base UI primitives), Tailwind CSS 4, lucide-react.
- TanStack Query (fetch/cache), TanStack Router (routing), TanStack Table (tables), Zustand (only when needed).
- Apache ECharts + echarts-for-react.
- date-fns, Zod (contract validation).
- No Next.js, no own DB, no extra libraries without concrete need.

## Visual identity

Professional data dashboard: dense, well organized, clear charts, legible UI.

- Desktop-first, CSS Grid panel layout, panels of different sizes by importance.
- Light warm background by default + dark mode.
- Sans-serif for navigation/content; monospace (tabular numbers) for values and tables.
- Subtle borders, minimal shadows, compact spacing.
- Semantic colors for positive/negative changes (green/red), small tinted change cells.
- Panel header: small uppercase monospace title, segmented tab toggles (e.g. `OFICIAL | BLUE | MEP`), icon actions (copy/expand), footer with source + date.
- Charts with tooltips and legends.
- Avoid: decorative gradients, big cards, empty space, distracting animations, landing-page style, too many colors.

## Navigation

- **Overview** `/`: inflation, dollar, country risk, reserves, GDP, unemployment, poverty, public debt, economic activity, legislative activity.
- **Economía** `/economia/*`: inflacion, tipo-de-cambio, reservas, riesgo-pais, bonos, deuda, actividad-economica (+ salarios, comercio exterior later).
- **Gobierno** `/gobierno/*`: presupuesto, ejecucion-presupuestaria, diputados, senadores, votaciones.
- **Sociedad** `/sociedad/*`: poblacion, pobreza, empleo, educacion, salud.
- **Territorio** `/territorio/*`: provincias, comparaciones.
- **Datos** `/datos`, `/datos/$dataset`: dataset explorer (search, filter, source, update date, CSV download, API link).

Detail routes show history, charts and source info.

## Overview dashboard rows

1. KPIs: YoY inflation, official dollar, country risk, reserves.
2. Economy: inflation evolution, FX evolution, macro indicators.
3. Markets: sovereign bonds, yield curve, historical country risk, quotes.
4. Government: budget execution, Congress composition, latest votes.
5. Society: poverty, unemployment, population, social indicators.

Start with panels that have reliable data sources. Never invent values.

## Components

- Layout: `AppLayout`, `AppHeader`, `AppSidebar`, `AppNavigation`, `DashboardGrid`.
- Panels: `DashboardPanel`, `DashboardPanelHeader`, `DashboardPanelContent`, `DashboardPanelActions` (title, description, actions, loading/error/empty, content).
- Metrics: `MetricCard`, `MetricValue`, `MetricChange`, `MetricSparkline`, `IndicatorHeader`.
- Charts: one common ECharts-based API (`DataChart` / `TimeSeriesChart`) covering line, bar, area, scatter.
- Tables (TanStack Table): `DashboardTable`, `DataTable`, `ComparisonTable`, `RankingTable` — sorting, filters, pagination, number formatting, changes, export.
- Metadata: `DataSourceBadge`, `LastUpdated`, `DataFrequency`, `DataCoverage`, `DataMethodology`.

## Data architecture

```
dashboard/src/
├── app/          router.tsx, providers.tsx, query-client.ts
├── components/   ui/ (shadcn generated) + layout/ dashboard/ panels/ metrics/ charts/ tables/ metadata/
├── features/     overview/ economia/ gobierno/ sociedad/ territorio/ datasets/
├── services/     api.ts, economia.ts, gobierno.ts, sociedad.ts, territorio.ts
├── hooks/        useInflacion.ts, useTipoCambio.ts, useRiesgoPais.ts, ...
├── lib/ types/ styles/
└── main.tsx
```

- No fetch in visual components; services + TanStack Query hooks.
- Typed contracts, Zod validation where useful.
- Loading / error / empty states everywhere.
- staleTime per source update frequency.
- Show traceability: agency, original source, data date vs publication date, frequency, unit, coverage, methodology.
- Conceptual indicator model (adapt per source, do not force):

```ts
interface Indicator {
  id: string; name: string; description?: string
  value: number; unit: string; date: string; frequency?: string
  source: { name: string; url?: string }
}
```

## Phases

1. Setup (Vite, pnpm, Tailwind 4, shadcn/Base UI, aliases, Router, Query, ECharts, ESLint/Prettier, folders).
2. Design system (typography, tokens, light/dark, AppLayout, nav, DashboardPanel, MetricCard, tables, states).
3. Overview dashboard.
4. ArgentinaDatos integration (endpoints, contracts, services, hooks, cache, errors).
5. Sections (Economía, Gobierno, Sociedad, Territorio, detail, dataset explorer).
6. Improvements (comparisons, rankings, maps, CSV, global search, responsive, perf, a11y).
7. Personalization (configurable layout) — future, keep architecture open.

## Quality

Strict TS, small reusable components, presentation separated from data access, no duplicated fetching, consistent design, accessibility, visible sources, never show stale data as current, never show fake data.

**Design principle: lots of data, little friction, maximum clarity.**
