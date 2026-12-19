import type { OgTileSpec } from '@/features/og/types'

/**
 * Per-route OG tile layout (max ~4). Dataset routes (`/datos/<id>`) are
 * resolved dynamically when chartable; otherwise text-only.
 */
export const OG_SPECS: Record<string, readonly OgTileSpec[]> = {
  '/': [
    { kind: 'bars', metric: 'dolar-vs-oficial' },
    { kind: 'sparkline', metric: 'riesgo-pais', points: 60 },
    { kind: 'sparkline', metric: 'inflacion-mensual', points: 36 },
    { kind: 'sparkline', metric: 'reservas', points: 60 },
  ],

  '/economia': [
    { kind: 'bars', metric: 'dolar-vs-oficial' },
    { kind: 'sparkline', metric: 'riesgo-pais', points: 60 },
    { kind: 'sparkline', metric: 'inflacion-mensual', points: 36 },
    { kind: 'sparkline', metric: 'reservas', points: 60 },
  ],
  '/economia/inflacion': [
    { kind: 'sparkline', metric: 'inflacion-mensual', points: 36 },
    { kind: 'sparkline', metric: 'inflacion-yoy', points: 36 },
  ],
  '/economia/tipo-de-cambio': [
    { kind: 'dumbbell', metric: 'dolar-vs-oficial' },
    { kind: 'sparkline', metric: 'dolar-oficial', points: 60 },
    { kind: 'sparkline', metric: 'dolar-blue', points: 60 },
    { kind: 'kpi', metric: 'dolar-mep' },
  ],
  '/economia/ahorro': [
    { kind: 'kpi', metric: 'plazo-fijo-best' },
    { kind: 'kpi', metric: 'billetera-best' },
    { kind: 'kpi', metric: 'money-market-best' },
    { kind: 'sparkline', metric: 'inflacion-mensual', points: 24 },
  ],
  '/economia/letras': [
    { kind: 'bars', metric: 'letras-tem-bars' },
    { kind: 'kpi', metric: 'letras-best-tem' },
    { kind: 'kpi', metric: 'letras-median-tem' },
  ],
  '/economia/riesgo-pais': [{ kind: 'sparkline', metric: 'riesgo-pais', points: 90 }],
  '/economia/reservas': [{ kind: 'sparkline', metric: 'reservas', points: 90 }],
  '/economia/actividad-economica': [
    { kind: 'sparkline', metric: 'emae-yoy', points: 36 },
    { kind: 'sparkline', metric: 'emae-nivel', points: 36 },
  ],
  '/economia/bonos': [
    { kind: 'kpi', metric: 'bono-cer-top' },
    { kind: 'bars', metric: 'bono-cer-top' },
  ],
  '/economia/bonos-usd': [
    { kind: 'kpi', metric: 'al30d' },
    { kind: 'kpi', metric: 'gd30d' },
    { kind: 'dumbbell', metric: 'al30d' },
  ],
  '/economia/ons': [
    { kind: 'kpi', metric: 'ons-top' },
    { kind: 'bars', metric: 'ons-top' },
  ],
  '/economia/cedears': [
    { kind: 'kpi', metric: 'cedear-top' },
    { kind: 'bars', metric: 'cedear-top' },
  ],
  '/economia/monetario': [
    { kind: 'sparkline', metric: 'badlar', points: 60 },
    { kind: 'sparkline', metric: 'tamar', points: 60 },
    { kind: 'kpi', metric: 'uva' },
    { kind: 'kpi', metric: 'base-monetaria' },
  ],

  '/gobierno': [
    { kind: 'kpi', metric: 'diputados-total' },
    { kind: 'kpi', metric: 'senadores-total' },
    { kind: 'sparkline', metric: 'fiscal-primario', points: 24 },
    { kind: 'bars', metric: 'bloques-diputados' },
  ],
  '/gobierno/diputados': [
    { kind: 'bars', metric: 'bloques-diputados' },
    { kind: 'kpi', metric: 'diputados-total' },
  ],
  '/gobierno/senadores': [
    { kind: 'bars', metric: 'bloques-senadores' },
    { kind: 'kpi', metric: 'senadores-total' },
  ],
  '/gobierno/presupuesto': [{ kind: 'sparkline', metric: 'fiscal-primario', points: 36 }],
  '/gobierno/ingresos-gastos': [
    { kind: 'sparkline', metric: 'fiscal-primario', points: 24 },
  ],
  '/gobierno/elecciones': [
    { kind: 'bars', metric: 'elecciones-ganador' },
    { kind: 'kpi', metric: 'elecciones-candidato-1' },
    { kind: 'kpi', metric: 'elecciones-candidato-2' },
    { kind: 'kpi', metric: 'elecciones-candidato-3' },
  ],

  '/sociedad': [
    { kind: 'sparkline', metric: 'desempleo', points: 24 },
    { kind: 'sparkline', metric: 'pobreza', points: 24 },
    { kind: 'sparkline', metric: 'poblacion', points: 24 },
  ],
  '/sociedad/empleo': [{ kind: 'sparkline', metric: 'desempleo', points: 36 }],
  '/sociedad/pobreza': [{ kind: 'sparkline', metric: 'pobreza', points: 36 }],
  '/sociedad/poblacion': [{ kind: 'sparkline', metric: 'poblacion', points: 36 }],

  '/territorio': [{ kind: 'bars', metric: 'provincias-top' }],
  '/territorio/provincias': [{ kind: 'bars', metric: 'provincias-top' }],
  '/territorio/mapa-fiscal': [{ kind: 'bars', metric: 'provincias-top' }],
  '/territorio/delitos': [{ kind: 'kpi', metric: 'delitos-total' }],

  '/datos': [{ kind: 'bars', metric: 'datasets-count' }],
}

/** Specs for a route, or empty (text-only OG) when none are defined. */
export function specsForRoute(route: string): readonly OgTileSpec[] {
  return OG_SPECS[route] ?? []
}
