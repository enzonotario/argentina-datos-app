import ReactEChartsCore from 'echarts-for-react/lib/core'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import echarts, { type EChartsMapOption } from '@/lib/echarts-map'
import { useChartThemeTokens } from '@/lib/chart-theme'
import {
  boundingCoordsFromFeatures,
  colorDomain,
  withoutPolarFeatures,
  choroplethPaletteColors,
  piecesFromBreaks,
  quantileBreaks,
  robustColorScale,
  scaleValue,
  unscaleValue,
  type ChoroplethPalette,
  type ChoroplethScale,
} from '@/lib/choropleth'
import { escapeHtml } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useGeoMap } from '@/hooks/territorio/useGeo'
import type { GeoFeatureCollection, GeoFeatureProperties } from '@/types/geo'

export type ChoroplethLevel = 'provincias' | 'departamentos'
export type ChoroplethLegend = 'continuous' | 'piecewise'
export type { ChoroplethPalette }

export interface ChoroplethTooltipContext {
  id: string
  properties: GeoFeatureProperties
  value: number | null
}

export interface ChoroplethMapProps {
  level: ChoroplethLevel
  values: Record<string, number | null>
  valueFormatter?: (value: number) => string
  /** Sequential color interpolation. Quantile/log help skewed count data. */
  scale?: ChoroplethScale
  legend?: ChoroplethLegend
  /** Extra tooltip lines under the formatted value. */
  tooltipExtra?: (ctx: ChoroplethTooltipContext) => string[]
  noDataColor?: string
  selectedId?: string | null
  onSelect?: (id: string) => void
  className?: string
  height?: number
  /**
   * Named color ramp from low to high. Defaults to `blues`.
   * `greenToRed` (low = better) and `redToGreen` (high = better) share a
   * muted green–yellow–red scale. `deficitSurplus` diverges around zero.
   */
  palette?: ChoroplethPalette
  /** Explicit ramp from low to high. Overrides `palette` when it has ≥ 2 colors. */
  colors?: string[]
  /**
   * Optional map bounds as `[[west, north], [east, south]]`.
   * Defaults to the feature extent, ignoring latitudes south of -60.
   */
  boundingCoords?: [[number, number], [number, number]]
  /** Draw province/department labels on the map. Default false. */
  showLabels?: boolean
  /** Short names keyed by feature id. Falls back to GeoJSON `nombre`. */
  labelNames?: Record<string, string>
  /** Continuous legend end labels. Defaults depend on the palette. */
  legendEnds?: [string, string]
  /** Force the color domain to be symmetric around zero. */
  centerZero?: boolean
  /**
   * Compress magnitude with a robust cap and square-root scale.
   * Opt-in: other maps keep the existing linear / quantile / log coloring.
   */
  robustScale?: boolean
}

/** Nudge labels off small province polygons so they do not cover neighbors. */
const PROVINCE_LABEL_OFFSET: Record<string, [number, number]> = {
  '02': [42, -2], // CABA → Río de la Plata
  '10': [2, 18], // Catamarca, south on its own polygon
  '18': [10, 8], // Corrientes
  '22': [44, 18], // Chaco, onto the eastern body
  '34': [18, -10], // Formosa
  '38': [-6, -20], // Jujuy, north
  '46': [8, 2], // La Rioja, stay on the province
  '50': [-8, 22], // Mendoza, south of San Luis
  '54': [30, 2], // Misiones, east
  '66': [-34, 6], // Salta, west
  '70': [-30, 6], // San Juan, west
  '74': [18, 8], // San Luis, east
  '86': [-2, 12], // Santiago del Estero, away from Chaco
  '90': [8, -4], // Tucumán, slight east toward its polygon
}

function parseCssColor(color: string): [number, number, number] | null {
  const hex = color.trim()
  if (hex.startsWith('#')) {
    const raw = hex.slice(1)
    const full =
      raw.length === 3
        ? raw
            .split('')
            .map((c) => c + c)
            .join('')
        : raw
    if (full.length !== 6) return null
    return [
      Number.parseInt(full.slice(0, 2), 16),
      Number.parseInt(full.slice(2, 4), 16),
      Number.parseInt(full.slice(4, 6), 16),
    ]
  }
  const rgb = hex.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i)
  if (!rgb) return null
  return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]
}

function mixHex(a: string, b: string, t: number): string {
  const from = parseCssColor(a)
  const to = parseCssColor(b)
  if (!from || !to) return a
  const u = Math.max(0, Math.min(1, t))
  const channel = (i: number) => Math.round(from[i]! + (to[i]! - from[i]!) * u)
  return `#${[channel(0), channel(1), channel(2)]
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('')}`
}

function colorOnRamp(
  colors: string[],
  value: number,
  min: number,
  max: number,
): string {
  if (colors.length === 0) return '#888888'
  if (colors.length === 1 || max === min) return colors[colors.length - 1]!
  const u = Math.max(0, Math.min(1, (value - min) / (max - min)))
  const scaled = u * (colors.length - 1)
  const i = Math.min(colors.length - 2, Math.floor(scaled))
  return mixHex(colors[i]!, colors[i + 1]!, scaled - i)
}

function relativeLuminance(color: string): number {
  const rgb = parseCssColor(color)
  if (!rgb) return 0.5
  const linear = rgb.map((channel) => {
    const s = channel / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!
}

function labelContrast(fill: string): { color: string; halo: string } {
  return relativeLuminance(fill) > 0.42
    ? { color: '#111827', halo: '#ffffff' }
    : { color: '#f8fafc', halo: '#0f172a' }
}

function scaledLabelOffset(
  offset: [number, number] | undefined,
  mapWidth: number,
): [number, number] | undefined {
  if (!offset) return undefined
  const scale = mapWidth > 0 ? Math.max(0.45, Math.min(1, mapWidth / 720)) : 1
  return [Math.round(offset[0] * scale), Math.round(offset[1] * scale)]
}

const registeredMaps = new Set<string>()

function mapKey(level: ChoroplethLevel): string {
  return `ad-geo-${level}-mainland`
}

function defaultFormatter(value: number): string {
  return value.toLocaleString('es-AR')
}

function ensureRegistered(key: string, geo: GeoFeatureCollection): void {
  if (registeredMaps.has(key)) return
  // Clone so the query cache is not mutated if the chart library annotates features.
  const cloned = JSON.parse(JSON.stringify(geo)) as GeoFeatureCollection
  cloned.features = withoutPolarFeatures(cloned.features)
  echarts.registerMap(key, cloned as Parameters<typeof echarts.registerMap>[1])
  registeredMaps.add(key)
}

function sequentialColors(
  isDark: boolean,
  palette: ChoroplethPalette,
  override?: string[],
): string[] {
  if (override && override.length >= 2) return override
  return choroplethPaletteColors(palette, isDark)
}

export function ChoroplethMap({
  level,
  values,
  valueFormatter = defaultFormatter,
  scale = 'linear',
  legend = 'continuous',
  tooltipExtra,
  noDataColor,
  selectedId,
  onSelect,
  className,
  height = 440,
  palette = 'blues',
  colors,
  boundingCoords,
  showLabels = false,
  labelNames,
  legendEnds,
  centerZero = false,
  robustScale = false,
}: ChoroplethMapProps) {
  const geoQuery = useGeoMap(level)
  const tokens = useChartThemeTokens()
  const chartRef = useRef<ReactEChartsCore>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [mapWidth, setMapWidth] = useState(0)

  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

  const propertiesById = useMemo(() => {
    const map = new Map<string, GeoFeatureProperties>()
    for (const feature of withoutPolarFeatures(geoQuery.data?.features ?? [])) {
      map.set(feature.properties.id, feature.properties)
    }
    return map
  }, [geoQuery.data])

  useEffect(() => {
    if (!geoQuery.data) return
    ensureRegistered(mapKey(level), geoQuery.data)
  }, [geoQuery.data, level])

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const observer = new ResizeObserver(() => {
      setMapWidth(el.clientWidth)
      chartRef.current?.getEchartsInstance()?.resize()
    })
    observer.observe(el)
    setMapWidth(el.clientWidth)
    return () => observer.disconnect()
  }, [geoQuery.data])

  const resetRoam = useCallback(() => {
    const instance = chartRef.current?.getEchartsInstance()
    if (!instance) return
    instance.setOption({
      series: [{ id: 'choropleth', zoom: 1, center: null }],
    })
  }, [])

  const option = useMemo<EChartsMapOption | null>(() => {
    if (!geoQuery.data) return null
    const key = mapKey(level)
    ensureRegistered(key, geoQuery.data)
    const emptyColor = noDataColor ?? (isDark ? '#334155' : '#e5e7eb')
    const ramp = sequentialColors(isDark, palette, colors)
    const diverging = centerZero || palette === 'deficitSurplus'

    const features = withoutPolarFeatures(geoQuery.data.features)
    const rawValues = features.map((f) => values[f.properties.id] ?? null)
    const domain = colorDomain(rawValues)
    const scaledFinite = domain.finite.map((v) => scaleValue(v, scale))
    const robust = robustScale ? robustColorScale(rawValues, { diverging }) : null
    let scaledMin = scaledFinite.length ? Math.min(...scaledFinite) : 0
    let scaledMax = scaledFinite.length ? Math.max(...scaledFinite) : 1
    if (robust) {
      scaledMin = robust.min
      scaledMax = robust.max
    } else if (diverging && scale === 'linear') {
      const absValues = domain.finite
        .map((value) => Math.abs(value))
        .sort((a, b) => a - b)
      const p90 =
        absValues.length === 0
          ? 1
          : absValues[
              Math.min(absValues.length - 1, Math.floor(0.9 * (absValues.length - 1)))
            ]!
      const absMax = Math.max(p90, 1e-9)
      scaledMin = -absMax
      scaledMax = absMax
    }

    const bounds = boundingCoords ?? boundingCoordsFromFeatures(features)

    const data = features.map((feature) => {
      const id = feature.properties.id
      const raw = values[id]
      const hasValue = raw != null && Number.isFinite(raw)
      let painted: number | undefined
      if (robust) {
        painted = robust.transform(raw) ?? undefined
      } else if (hasValue) {
        const scaled = scaleValue(raw, scale)
        painted =
          diverging && scale === 'linear'
            ? Math.max(scaledMin, Math.min(scaledMax, scaled))
            : scaled
      }
      const labelOffset =
        showLabels && level === 'provincias'
          ? scaledLabelOffset(PROVINCE_LABEL_OFFSET[id], mapWidth)
          : undefined
      const fill =
        hasValue && painted != null
          ? colorOnRamp(ramp, painted, scaledMin, scaledMax)
          : emptyColor
      const contrast = labelContrast(fill)
      return {
        name: id,
        id,
        value: painted,
        raw: hasValue ? raw : null,
        selected: selectedId === id,
        itemStyle: hasValue ? undefined : { areaColor: emptyColor },
        label: showLabels
          ? {
              ...(labelOffset ? { offset: labelOffset } : {}),
              color: contrast.color,
              textBorderColor: contrast.halo,
            }
          : undefined,
      }
    })

    const usePiecewise =
      !robust && !diverging && (legend === 'piecewise' || scale === 'quantile')
    const pieces = usePiecewise
      ? piecesFromBreaks(
          scale === 'quantile'
            ? quantileBreaks(scaledFinite, 6)
            : quantileBreaks(scaledFinite.length ? scaledFinite : [0, 1], 5),
        )
      : undefined
    const legendText =
      legendEnds ??
      (diverging
        ? (['Superávit', 'Déficit'] as [string, string])
        : (['Mayor', 'Menor'] as [string, string]))

    return {
      animation: false,
      tooltip: {
        trigger: 'item',
        backgroundColor: tokens.popover,
        borderColor: tokens.border,
        textStyle: {
          color: tokens.foreground,
          fontSize: 11,
          fontFamily: 'IBM Plex Sans, sans-serif',
        },
        formatter: (params: unknown) => {
          const p = params as {
            name?: string
            data?: { id?: string; raw?: number | null }
          }
          const id = p.data?.id ?? p.name ?? ''
          const props = propertiesById.get(id)
          const nombre = props?.nombre ?? id
          const provincia = props?.provinciaNombre
          const raw = p.data?.raw
          const lines = [`<strong>${escapeHtml(nombre)}</strong>`]
          if (provincia && provincia !== nombre) {
            lines.push(escapeHtml(provincia))
          }
          if (raw == null || !Number.isFinite(raw)) {
            lines.push('Sin dato')
          } else {
            lines.push(escapeHtml(valueFormatter(raw)))
          }
          if (props) {
            const extra = tooltipExtra?.({
              id,
              properties: props,
              value: raw ?? null,
            })
            for (const line of extra ?? []) lines.push(escapeHtml(line))
          }
          return lines.join('<br/>')
        },
      },
      visualMap: usePiecewise
        ? {
            type: 'piecewise' as const,
            pieces: (pieces ?? []).map((piece) => ({
              min: piece.min,
              max: piece.max,
              label:
                scale === 'log'
                  ? `${valueFormatter(unscaleValue(piece.min, scale))} – ${valueFormatter(unscaleValue(piece.max, scale))}`
                  : `${valueFormatter(unscaleValue(piece.min, scale))} – ${valueFormatter(unscaleValue(piece.max, scale))}`,
            })),
            left: 8,
            bottom: 8,
            itemWidth: 10,
            itemHeight: 10,
            textStyle: {
              color: tokens.muted,
              fontSize: 10,
              fontFamily: 'IBM Plex Mono, monospace',
            },
            inRange: { color: ramp },
            outOfRange: { color: emptyColor },
          }
        : {
            type: 'continuous' as const,
            min: scaledMin,
            max: scaledMax === scaledMin ? scaledMin + 1 : scaledMax,
            left: 8,
            bottom: 8,
            text: legendText,
            formatter: robust
              ? (value: unknown) => {
                  const t = typeof value === 'number' ? value : Number(value)
                  if (!Number.isFinite(t)) return ''
                  if (robust.diverging) {
                    if (t >= 1 - 1e-9) {
                      return `≥ ${valueFormatter(robust.cap)}`
                    }
                    if (t <= -1 + 1e-9) {
                      return `≤ ${valueFormatter(-robust.cap)}`
                    }
                    if (Math.abs(t) < 1e-9) return valueFormatter(0)
                    const raw = Math.sign(t) * robust.cap * t * t
                    return valueFormatter(raw)
                  }
                  if (t >= 1 - 1e-9) return `≥ ${valueFormatter(robust.cap)}`
                  if (t <= 1e-9) return valueFormatter(Math.max(0, domain.min))
                  return valueFormatter(robust.cap * t * t)
                }
              : undefined,
            textStyle: {
              color: tokens.muted,
              fontSize: 10,
              fontFamily: 'IBM Plex Mono, monospace',
            },
            inRange: { color: ramp },
            outOfRange: { color: emptyColor },
            calculable: false,
            itemWidth: 10,
            itemHeight: 80,
          },
      series: [
        {
          id: 'choropleth',
          type: 'map' as const,
          map: key,
          roam: true,
          scaleLimit: { min: 0.6, max: 12 },
          selectedMode: 'single',
          nameProperty: 'id',
          boundingCoords: bounds,
          layoutCenter: ['50%', '52%'],
          layoutSize: showLabels && level === 'provincias' ? '84%' : '92%',
          aspectScale: 0.85,
          data,
          itemStyle: {
            areaColor: emptyColor,
            borderColor: isDark ? 'rgba(226, 232, 240, 0.42)' : 'rgba(55, 48, 40, 0.38)',
            borderWidth: level === 'departamentos' ? 0.45 : 0.8,
          },
          label: {
            show: showLabels,
            fontSize: mapWidth > 0 && mapWidth < 480 ? 6 : 9,
            lineHeight: mapWidth > 0 && mapWidth < 480 ? 8 : 11,
            fontFamily: 'IBM Plex Sans, sans-serif',
            color: isDark ? '#f8fafc' : '#111827',
            textBorderColor: isDark ? '#0f172a' : '#ffffff',
            textBorderWidth: 3,
            textShadowColor: isDark
              ? 'rgba(15, 23, 42, 0.85)'
              : 'rgba(255, 255, 255, 0.9)',
            textShadowBlur: 4,
            formatter: (params: unknown) => {
              const p = params as {
                name?: string
                data?: { id?: string; raw?: number | null }
              }
              const id = p.data?.id ?? p.name ?? ''
              const short = labelNames?.[id] ?? propertiesById.get(id)?.nombre ?? id
              const raw = p.data?.raw
              if (raw == null || !Number.isFinite(raw)) return short
              return `${short}\n${valueFormatter(raw)}`
            },
          },
          labelLayout: showLabels ? { hideOverlap: false } : undefined,
          emphasis: {
            label: { show: showLabels },
            itemStyle: {
              areaColor: tokens.chart3,
              borderColor: tokens.foreground,
              borderWidth: 1,
            },
          },
          select: {
            itemStyle: {
              areaColor: tokens.chart3,
              borderColor: tokens.foreground,
              borderWidth: 1.2,
            },
            label: { show: showLabels },
          },
        },
      ],
    }
  }, [
    geoQuery.data,
    level,
    values,
    valueFormatter,
    scale,
    legend,
    tooltipExtra,
    noDataColor,
    selectedId,
    palette,
    colors,
    boundingCoords,
    showLabels,
    labelNames,
    legendEnds,
    centerZero,
    robustScale,
    tokens,
    isDark,
    propertiesById,
    mapWidth,
  ])

  const onEvents = useMemo(
    () => ({
      click: (params: { data?: { id?: string }; name?: string }) => {
        const id = params.data?.id ?? params.name
        if (id && onSelect) onSelect(id)
      },
    }),
    [onSelect],
  )

  let body: ReactNode
  if (geoQuery.isError) {
    body = (
      <div className="text-destructive flex h-full items-center justify-center font-mono text-xs">
        No se pudo cargar la geometría del mapa
      </div>
    )
  } else if (!geoQuery.data || !option) {
    body = (
      <div className="text-muted-foreground flex h-full items-center justify-center font-mono text-xs">
        Cargando mapa…
      </div>
    )
  } else {
    body = (
      <>
        <ReactEChartsCore
          ref={chartRef}
          echarts={echarts}
          option={option}
          style={{ height: '100%', width: '100%' }}
          notMerge
          onEvents={onEvents}
          opts={{ renderer: 'canvas' }}
        />
        <button
          type="button"
          onClick={resetRoam}
          className="border-border bg-background/90 text-muted-foreground hover:text-foreground absolute top-2 right-2 z-10 rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase"
        >
          Restablecer zoom
        </button>
      </>
    )
  }

  return (
    <div ref={wrapRef} className={cn('relative w-full', className)} style={{ height }}>
      {body}
      {selectedId ? (
        <span className="sr-only">Unidad seleccionada: {selectedId}</span>
      ) : null}
    </div>
  )
}
