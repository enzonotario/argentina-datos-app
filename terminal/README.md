# ArgentinaDatos Terminal

React + Vite app for `app.argentinadatos.com`. See `../TERMINAL_PLAN.md`.

```bash
pnpm install
pnpm dev
pnpm build
pnpm lint
```

## Widgets

Embeddable panels: `/embed/{id}?theme=light|dark|auto&range=…` (no top nav). See **Widgets** in [`../TERMINAL_DATA_SOURCES.md`](../TERMINAL_DATA_SOURCES.md). Registry: `src/features/embed/registry.tsx`. No `X-Frame-Options` / `frame-ancestors` in Vite or `vercel.json` — iframes are allowed.
