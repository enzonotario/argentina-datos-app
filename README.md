# ArgentinaDatos Dashboard

React + Vite app for [dashboard.argentinadatos.com](https://dashboard.argentinadatos.com). See [`DASHBOARD_PLAN.md`](DASHBOARD_PLAN.md).

```bash
pnpm install
pnpm dev
pnpm build
pnpm lint
```

## Widgets

Embeddable panels: `/embed/{id}?theme=light|dark|auto&range=…` (no top nav). See **Widgets** in [`DASHBOARD_DATA_SOURCES.md`](DASHBOARD_DATA_SOURCES.md). Registry: `src/features/embed/registry.tsx`. No `X-Frame-Options` / `frame-ancestors` in Vite or `nginx.conf` — iframes are allowed.

## Deploy

Static build (`pnpm build` prerenders every route and its OG image) served by nginx (`Dockerfile`, `nginx.conf`) on Coolify.

`vercel.json` only keeps the legacy `app.argentinadatos.com` project redirecting to this site.
