export interface IndicatorSource {
  name: string
  url?: string
}

export interface Indicator {
  id: string
  name: string
  description?: string
  value: number
  unit: string
  date: string
  frequency?: string
  change?: number
  changePercent?: number
  source: IndicatorSource
}
