/**
 * Heatmap-capable ECharts instance. Imports core registration then adds
 * HeatmapChart so the common chart chunk stays smaller (same pattern as
 * `@/lib/echarts-map`). ECharts requires a visualMap on every heatmap series;
 * `CountHeatmap` colors cells per item and passes an opacity-only visualMap.
 */
import echarts from '@/lib/echarts'
import { HeatmapChart } from 'echarts/charts'
import type { ComposeOption } from 'echarts/core'
import { VisualMapComponent } from 'echarts/components'
import type { HeatmapSeriesOption } from 'echarts/charts'
import type { VisualMapComponentOption } from 'echarts/components'
import type { EChartsOption as BaseOption } from '@/lib/echarts'

echarts.use([HeatmapChart, VisualMapComponent])

export type EChartsHeatmapOption = ComposeOption<HeatmapSeriesOption | VisualMapComponentOption> & BaseOption

export default echarts
