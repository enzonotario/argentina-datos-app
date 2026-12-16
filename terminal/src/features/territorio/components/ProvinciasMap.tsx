import ReactEChartsCore from 'echarts-for-react/lib/core'
import { useEffect, useMemo, useState } from 'react'
import echarts, { type EChartsMapOption } from '@/lib/echarts-map'
import { useChartThemeTokens } from '@/lib/chart-theme'
import type { ProvinciaRankingRow } from '@/types/territorio'
import { cn } from '@/lib/utils'

const MAP_NAME = 'argentina-provincias'

/** Source/license: see src/features/territorio/data/SOURCE.txt */
const GEOJSON_URL = new URL('../data/provincias.json', import.meta.url).href

interface ProvinciasMapProps {
  rows: ProvinciaRankingRow[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  className?: string
  height?: number
}

export function ProvinciasMap({
  rows,
  selectedId,
  onSelect,
  className,
  height = 420,
}: ProvinciasMapProps) {
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const tokens = useChartThemeTokens()

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(GEOJSON_URL)
        if (!res.ok) throw new Error(`GeoJSON HTTP ${res.status}`)
        const geo = await res.json()
        echarts.registerMap(MAP_NAME, geo)
        if (!cancelled) setReady(true)
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Error al cargar mapa')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const option = useMemo<EChartsMapOption>(() => {
    const data = rows
      .filter((r) => r.poblacion != null)
      .map((r) => ({
        name: r.nombre,
        value: r.poblacion as number,
        id: r.id,
      }))

    return {
      animation: false,
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          const p = params as { name?: string; value?: number }
          if (p.value == null || !Number.isFinite(p.value)) {
            return `${p.name ?? ''}: sin dato`
          }
          return `${p.name}<br/>Población: ${Math.round(p.value).toLocaleString('es-AR')}`
        },
      },
      visualMap: {
        min: data.length ? Math.min(...data.map((d) => d.value)) : 0,
        max: data.length ? Math.max(...data.map((d) => d.value)) : 1,
        left: 8,
        bottom: 8,
        text: ['Mayor', 'Menor'],
        textStyle: {
          color: tokens.muted,
          fontSize: 10,
          fontFamily: 'IBM Plex Mono, monospace',
        },
        inRange: {
          color: ['#e8eefc', tokens.chart1],
        },
        calculable: false,
        itemWidth: 10,
        itemHeight: 80,
      },
      series: [
        {
          id: 'provincias',
          name: 'Población',
          type: 'map',
          map: MAP_NAME,
          roam: true,
          scaleLimit: { min: 0.8, max: 8 },
          selectedMode: 'single',
          nameProperty: 'nombre',
          data,
          itemStyle: {
            borderColor: tokens.border,
            borderWidth: 0.6,
          },
          emphasis: {
            label: { show: true, fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' },
            itemStyle: { areaColor: tokens.chart3 },
          },
          select: {
            itemStyle: { areaColor: tokens.chart3 },
          },
        },
      ],
    }
  }, [rows, tokens])

  const onEvents = useMemo(
    () => ({
      click: (params: { data?: { id?: string }; name?: string }) => {
        const id =
          params.data?.id ?? rows.find((r) => r.nombre === params.name)?.id
        if (id && onSelect) onSelect(id)
      },
    }),
    [onSelect, rows],
  )

  if (loadError) {
    return (
      <div
        className={cn('text-destructive flex items-center justify-center font-mono text-xs', className)}
        style={{ height }}
      >
        {loadError}
      </div>
    )
  }

  if (!ready) {
    return (
      <div
        className={cn('text-muted-foreground flex items-center justify-center font-mono text-xs', className)}
        style={{ height }}
      >
        Cargando mapa…
      </div>
    )
  }

  return (
    <div className={cn('w-full', className)} style={{ height }}>
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        style={{ height: '100%', width: '100%' }}
        notMerge
        onEvents={onEvents}
        opts={{ renderer: 'canvas' }}
      />
      {selectedId ? (
        <span className="sr-only">Provincia seleccionada: {selectedId}</span>
      ) : null}
    </div>
  )
}
