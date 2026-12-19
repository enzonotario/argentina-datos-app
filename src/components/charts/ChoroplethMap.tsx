import ReactEChartsCore from 'echarts-for-react/lib/core'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
   * muted green–yellow–red scale.
   */
  palette?: ChoroplethPalette
  /** Explicit ramp from low to high. Overrides `palette` when it has ≥ 2 colors. */
  colors?: string[]
  /**
   * Optional map bounds as `[[west, north], [east, south]]`.
   * Defaults to the feature extent, ignoring latitudes south of -60.
   */
  boundingCoords?: [[number, number], [number, number]]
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
}: ChoroplethMapProps) {
  const geoQuery = useGeoMap(level)
  const tokens = useChartThemeTokens()
  const chartRef = useRef<ReactEChartsCore>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  const isDark =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark')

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
      chartRef.current?.getEchartsInstance()?.resize()
    })
    observer.observe(el)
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

    const features = withoutPolarFeatures(geoQuery.data.features)
    const rawValues = features.map((f) => values[f.properties.id] ?? null)
    const domain = colorDomain(rawValues)
    const scaledFinite = domain.finite.map((v) => scaleValue(v, scale))
    const scaledMin = scaledFinite.length ? Math.min(...scaledFinite) : 0
    const scaledMax = scaledFinite.length ? Math.max(...scaledFinite) : 1

    const bounds =
      boundingCoords ?? boundingCoordsFromFeatures(features)

    const data = features.map((feature) => {
      const id = feature.properties.id
      const raw = values[id]
      const hasValue = raw != null && Number.isFinite(raw)
      return {
        name: id,
        id,
        value: hasValue ? scaleValue(raw, scale) : undefined,
        raw: hasValue ? raw : null,
        selected: selectedId === id,
        itemStyle: hasValue ? undefined : { areaColor: emptyColor },
      }
    })

    const usePiecewise = legend === 'piecewise' || scale === 'quantile'
    const pieces = usePiecewise
      ? piecesFromBreaks(
          scale === 'quantile'
            ? quantileBreaks(scaledFinite, 6)
            : quantileBreaks(scaledFinite.length ? scaledFinite : [0, 1], 5),
        )
      : undefined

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
            text: ['Mayor', 'Menor'],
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
          layoutSize: '92%',
          aspectScale: 0.85,
          data,
          itemStyle: {
            areaColor: emptyColor,
            borderColor: isDark ? 'rgba(226, 232, 240, 0.42)' : 'rgba(55, 48, 40, 0.38)',
            borderWidth: level === 'departamentos' ? 0.45 : 0.8,
          },
          emphasis: {
            label: { show: false },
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
            label: { show: false },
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
    tokens,
    isDark,
    propertiesById,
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
    <div
      ref={wrapRef}
      className={cn('relative w-full', className)}
      style={{ height }}
    >
      {body}
      {selectedId ? (
        <span className="sr-only">Unidad seleccionada: {selectedId}</span>
      ) : null}
    </div>
  )
}
