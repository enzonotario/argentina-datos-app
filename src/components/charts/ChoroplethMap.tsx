import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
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
  /** Pixel height, or `'fill'` to stretch with the parent (min 420px). */
  height?: number | 'fill'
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
  '10': [-12, 22], // Catamarca, south on its own polygon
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
  '86': [10, 10], // Santiago del Estero, away from Chaco
  '90': [8, -4], // Tucumán, slight east toward its polygon
  '94': [-100, 38], // Tierra del Fuego, onto Isla Grande (centroid includes Malvinas)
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

/** Below this map width the visualMap sits under the chart so it cannot cover Patagonia. */
const COMPACT_LEGEND_MAX_WIDTH = 640

function parseCssRgb(color: string): [number, number, number] | null {
  const hex = color.trim().match(/^#([0-9a-f]{6})$/i)
  if (hex) {
    const n = Number.parseInt(hex[1]!, 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  }
  const rgb = color.trim().match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i)
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]
  return null
}

function colorAtRamp(ramp: string[], t: number): string {
  if (ramp.length === 0) return '#888888'
  if (ramp.length === 1) return ramp[0]!
  const x = Math.max(0, Math.min(1, t)) * (ramp.length - 1)
  const i = Math.min(ramp.length - 2, Math.floor(x))
  const frac = x - i
  const a = parseCssRgb(ramp[i]!)
  const b = parseCssRgb(ramp[i + 1]!)
  if (!a || !b) return ramp[Math.round(x)] ?? ramp[0]!
  const mix = (channel: 0 | 1 | 2) =>
    Math.round(a[channel] + (b[channel] - a[channel]) * frac)
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`
}

type CompactLegendModel =
  | {
      kind: 'piecewise'
      muted: string
      pieces: Array<{ color: string; label: string }>
    }
  | {
      kind: 'continuous'
      muted: string
      colors: string[]
      minLabel: string
      maxLabel: string
    }

function ChoroplethCompactLegend({ model }: { model: CompactLegendModel }) {
  if (model.kind === 'piecewise') {
    return (
      <div
        className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-2 py-1.5"
        role="img"
        aria-label="Leyenda del mapa"
      >
        {model.pieces.map((piece) => (
          <span
            key={`${piece.label}-${piece.color}`}
            className="inline-flex max-w-full items-center gap-1 font-mono text-[9px] leading-none"
            style={{ color: model.muted }}
            title={piece.label}
          >
            <span
              className="size-2.5 shrink-0 rounded-[1px]"
              style={{ backgroundColor: piece.color }}
            />
            <span className="max-w-[11rem] truncate">{piece.label}</span>
          </span>
        ))}
      </div>
    )
  }

  return (
    <div
      className="flex flex-col gap-1 px-2 py-1.5 font-mono text-[10px] leading-none"
      style={{ color: model.muted }}
      role="img"
      aria-label={`Leyenda del mapa: ${model.minLabel} a ${model.maxLabel}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 truncate" title={model.minLabel}>
          {model.minLabel}
        </span>
        <span className="min-w-0 truncate text-right" title={model.maxLabel}>
          {model.maxLabel}
        </span>
      </div>
      <span
        className="h-2 w-full rounded-sm"
        style={{
          background: `linear-gradient(to right, ${model.colors.join(', ')})`,
        }}
      />
    </div>
  )
}

function isCompactLegendWidth(mapWidth: number): boolean {
  if (mapWidth > 0) return mapWidth < COMPACT_LEGEND_MAX_WIDTH
  return typeof window !== 'undefined' && window.innerWidth < COMPACT_LEGEND_MAX_WIDTH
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
  const chartBoxRef = useRef<HTMLDivElement>(null)
  const [mapWidth, setMapWidth] = useState(0)
  const compactLegend = isCompactLegendWidth(mapWidth)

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
    const wrap = wrapRef.current
    if (!wrap) return
    const observer = new ResizeObserver(() => {
      setMapWidth(wrap.clientWidth)
      chartRef.current?.getEchartsInstance()?.resize()
    })
    observer.observe(wrap)
    if (chartBoxRef.current) observer.observe(chartBoxRef.current)
    setMapWidth(wrap.clientWidth)
    return () => observer.disconnect()
  }, [geoQuery.data])

  const resetRoam = useCallback(() => {
    const instance = chartRef.current?.getEchartsInstance()
    if (!instance) return
    instance.setOption({
      series: [{ id: 'choropleth', zoom: 1, center: null }],
    })
  }, [])

  const chartModel = useMemo<{
    option: EChartsMapOption
    legend: CompactLegendModel | null
  } | null>(() => {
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
      return {
        name: id,
        id,
        value: painted,
        raw: hasValue ? raw : null,
        selected: selectedId === id,
        itemStyle: hasValue ? undefined : { areaColor: emptyColor },
        label: labelOffset ? { offset: labelOffset } : undefined,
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

    const pieceLabel = (min: number, max: number) =>
      `${valueFormatter(unscaleValue(min, scale))} – ${valueFormatter(unscaleValue(max, scale))}`

    const formatContinuous = (t: number): string => {
      if (!robust) return valueFormatter(unscaleValue(t, scale))
      if (robust.diverging) {
        if (t >= 1 - 1e-9) return `≥ ${valueFormatter(robust.cap)}`
        if (t <= -1 + 1e-9) return `≤ ${valueFormatter(-robust.cap)}`
        if (Math.abs(t) < 1e-9) return valueFormatter(0)
        const raw = Math.sign(t) * robust.cap * t * t
        return valueFormatter(raw)
      }
      if (t >= 1 - 1e-9) return `≥ ${valueFormatter(robust.cap)}`
      if (t <= 1e-9) return valueFormatter(Math.max(0, domain.min))
      return valueFormatter(robust.cap * t * t)
    }

    const continuousMax = scaledMax === scaledMin ? scaledMin + 1 : scaledMax
    const compactLegendModel: CompactLegendModel | null = compactLegend
      ? usePiecewise
        ? {
            kind: 'piecewise',
            muted: tokens.muted,
            pieces: (pieces ?? []).map((piece, index, list) => ({
              color: colorAtRamp(ramp, list.length <= 1 ? 0 : index / (list.length - 1)),
              label: pieceLabel(piece.min, piece.max),
            })),
          }
        : {
            kind: 'continuous',
            muted: tokens.muted,
            colors: ramp,
            minLabel: `${legendText[1]} · ${formatContinuous(scaledMin)}`,
            maxLabel: `${formatContinuous(continuousMax)} · ${legendText[0]}`,
          }
      : null

    return {
      legend: compactLegendModel,
      option: {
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
              show: !compactLegend,
              pieces: (pieces ?? []).map((piece) => ({
                min: piece.min,
                max: piece.max,
                label: pieceLabel(piece.min, piece.max),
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
              show: !compactLegend,
              min: scaledMin,
              max: continuousMax,
              left: 8,
              bottom: 8,
              text: legendText,
              formatter: robust
                ? (value: unknown) => {
                    const t = typeof value === 'number' ? value : Number(value)
                    if (!Number.isFinite(t)) return ''
                    return formatContinuous(t)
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
              borderColor: isDark
                ? 'rgba(226, 232, 240, 0.42)'
                : 'rgba(55, 48, 40, 0.38)',
              borderWidth: level === 'departamentos' ? 0.45 : 0.8,
            },
            label: {
              show: showLabels,
              fontSize: mapWidth > 0 && mapWidth < 480 ? 7 : 10,
              lineHeight: mapWidth > 0 && mapWidth < 480 ? 9 : 12,
              fontFamily: 'IBM Plex Sans, sans-serif',
              color: isDark ? '#f8fafc' : '#111827',
              backgroundColor: isDark
                ? 'rgba(15, 23, 42, 0.82)'
                : 'rgba(255, 255, 255, 0.88)',
              borderRadius: 2,
              padding: [1, 3],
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
      },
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
    compactLegend,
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

  const option = chartModel?.option ?? null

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

  const fill = height === 'fill'

  return (
    <div
      ref={wrapRef}
      className={cn(
        'relative flex w-full flex-col',
        fill && 'h-full min-h-[420px]',
        className,
      )}
      style={fill ? undefined : { height }}
    >
      <div ref={chartBoxRef} className="relative min-h-0 w-full flex-1">
        {body}
      </div>
      {chartModel?.legend ? (
        <div className="border-border shrink-0 border-t">
          <ChoroplethCompactLegend model={chartModel.legend} />
        </div>
      ) : null}
      {selectedId ? (
        <span className="sr-only">Unidad seleccionada: {selectedId}</span>
      ) : null}
    </div>
  )
}
