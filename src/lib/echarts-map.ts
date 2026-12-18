/**
 * Map-capable ECharts instance for territorio. Imports core registration then
 * adds MapChart + geo/visualMap so the common chart chunk stays smaller.
 */
import echarts from '@/lib/echarts'
import { MapChart } from 'echarts/charts'
import { GeoComponent, VisualMapComponent } from 'echarts/components'
import type { ComposeOption } from 'echarts/core'
import type { MapSeriesOption } from 'echarts/charts'
import type { GeoComponentOption, VisualMapComponentOption } from 'echarts/components'
import type { EChartsOption as BaseOption } from '@/lib/echarts'

echarts.use([MapChart, GeoComponent, VisualMapComponent])

export type EChartsMapOption = ComposeOption<
  | MapSeriesOption
  | GeoComponentOption
  | VisualMapComponentOption
> &
  BaseOption

export default echarts
