import type { MandatoPeriodo } from '@/features/gobierno/lib/mandatos'

/** Band label portrait size in CSS pixels. */
export const BAND_PORTRAIT_SIZE = 16
const LABEL_FONT_SIZE = 10
const LABEL_GAP = 4
const LABEL_EDGE_PAD = 4
const LABEL_FONT = `${LABEL_FONT_SIZE}px "IBM Plex Mono", ui-monospace, monospace`

/** Subtle alternating fills that stay readable on light and dark plots. */
export function presidentialBandFills(dark: boolean): string[] {
  if (dark) {
    return [
      'rgba(248, 113, 113, 0.14)',
      'rgba(148, 163, 184, 0.13)',
      'rgba(56, 189, 248, 0.14)',
      'rgba(125, 211, 252, 0.12)',
      'rgba(250, 204, 21, 0.13)',
      'rgba(192, 132, 252, 0.14)',
      'rgba(45, 212, 191, 0.12)',
      'rgba(251, 146, 60, 0.13)',
    ]
  }
  return [
    'rgba(185, 28, 28, 0.10)',
    'rgba(71, 85, 105, 0.09)',
    'rgba(2, 132, 199, 0.11)',
    'rgba(3, 105, 161, 0.10)',
    'rgba(202, 138, 4, 0.11)',
    'rgba(126, 34, 206, 0.10)',
    'rgba(13, 148, 136, 0.10)',
    'rgba(194, 65, 12, 0.10)',
  ]
}

export interface PresidentialBandLabelLayout {
  show: boolean
  showPortrait: boolean
  text: string
}

export interface PresidentialMarkAreaStyle {
  muted: string
  dark: boolean
  portraits: Readonly<Record<string, string>>
  plotWidth: number
}

function measureLabel(text: string): number {
  const fallback = Math.ceil(text.length * LABEL_FONT_SIZE * 0.62)
  if (typeof document === 'undefined') return fallback
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return fallback
  ctx.font = LABEL_FONT
  return Math.ceil(ctx.measureText(text).width)
}

/** Minimum band width in CSS pixels before a portrait is drawn. */
export const BAND_PORTRAIT_MIN_WIDTH = 60

function bandIndexRange(
  fechas: readonly string[],
  periodo: MandatoPeriodo,
): { start: number; endExclusive: number } | null {
  const start = fechas.indexOf(periodo.inicioSerie)
  if (start < 0) return null
  if (periodo.finExclusiveSerie) {
    const endExclusive = fechas.indexOf(periodo.finExclusiveSerie)
    if (endExclusive < 0 || endExclusive <= start) return null
    return { start, endExclusive }
  }
  const end = fechas.indexOf(periodo.finSerie)
  if (end < 0 || end < start) return null
  return { start, endExclusive: end + 1 }
}

/**
 * Decide which band labels fit: portrait + name, name only, or hidden.
 * Later labels yield when they would overlap a previously placed one.
 */
export function layoutPresidentialBandLabels(
  mandatos: readonly MandatoPeriodo[],
  fechas: readonly string[],
  plotWidth: number,
): PresidentialBandLabelLayout[] {
  const n = fechas.length
  const width = Math.max(0, plotWidth)
  const layouts: PresidentialBandLabelLayout[] = mandatos.map(() => ({
    show: false,
    showPortrait: false,
    text: '',
  }))
  if (n === 0 || width <= 0) return layouts

  const placed: Array<{ left: number; right: number }> = []

  mandatos.forEach((periodo, index) => {
    const range = bandIndexRange(fechas, periodo)
    if (!range) return
    const bandWidth = ((range.endExclusive - range.start) / n) * width
    const center = ((range.start + range.endExclusive) / 2 / n) * width
    const text = periodo.etiqueta

    const candidates: Array<{ showPortrait: boolean; text: string }> = []
    if (bandWidth >= BAND_PORTRAIT_MIN_WIDTH) {
      candidates.push({ showPortrait: true, text })
      candidates.push({ showPortrait: true, text: '' })
    }
    candidates.push({ showPortrait: false, text })

    for (const candidate of candidates) {
      const textWidth = candidate.text ? measureLabel(candidate.text) : 0
      const contentWidth =
        (candidate.showPortrait ? BAND_PORTRAIT_SIZE + (candidate.text ? LABEL_GAP : 0) : 0) +
        textWidth
      if (contentWidth + LABEL_EDGE_PAD > bandWidth) continue
      const left = center - contentWidth / 2
      const right = center + contentWidth / 2
      const overlaps = placed.some(
        (box) => left < box.right + LABEL_GAP && right > box.left - LABEL_GAP,
      )
      if (overlaps) continue
      layouts[index] = {
        show: true,
        showPortrait: candidate.showPortrait,
        text: candidate.text,
      }
      placed.push({ left, right })
      return
    }
  })

  return layouts
}

/** ECharts markArea for presidential terms, clipped to the plotted categories. */
export function presidentialBandsMarkArea(
  mandatos: readonly MandatoPeriodo[],
  fechas: readonly string[],
  style: PresidentialMarkAreaStyle,
) {
  const fills = presidentialBandFills(style.dark)
  const layouts = layoutPresidentialBandLabels(mandatos, fechas, style.plotWidth)

  return {
    silent: true,
    z: 0,
    data: mandatos.map((periodo, index) => {
      const layout = layouts[index] ?? { show: false, showPortrait: false, text: '' }
      const portrait = style.portraits[periodo.nombre]
      const showPortrait = layout.showPortrait && Boolean(portrait)
      const rich: Record<string, Record<string, unknown>> = {
        [`n${index}`]: {
          color: style.muted,
          fontSize: LABEL_FONT_SIZE,
          fontFamily: 'IBM Plex Mono, monospace',
          padding: showPortrait ? [1, 0, 0, LABEL_GAP] : 0,
          verticalAlign: 'middle',
        },
      }
      if (showPortrait && portrait) {
        rich[`p${index}`] = {
          height: BAND_PORTRAIT_SIZE,
          width: BAND_PORTRAIT_SIZE,
          backgroundColor: { image: portrait },
          verticalAlign: 'middle',
        }
      }
      const formatter = !layout.show
        ? ''
        : showPortrait && layout.text
          ? `{p${index}|}{n${index}|${layout.text}}`
          : showPortrait
            ? `{p${index}|}`
            : `{n${index}|${layout.text}}`

      return [
        {
          name: periodo.etiqueta,
          xAxis: periodo.inicioSerie,
          itemStyle: { color: fills[index % fills.length]! },
          label: {
            show: layout.show,
            position: 'insideTop' as const,
            distance: 4,
            formatter,
            rich,
          },
        },
        { xAxis: periodo.finExclusiveSerie ?? periodo.finSerie },
      ] as [
        {
          name: string
          xAxis: string
          itemStyle: { color: string }
          label: {
            show: boolean
            position: 'insideTop'
            distance: number
            formatter: string
            rich: Record<string, Record<string, unknown>>
          }
        },
        { xAxis: string },
      ]
    }),
  }
}

/** Clip plotted categories to a dataZoom window (percent 0–100). */
export function visibleCategorySlice(
  fechas: readonly string[],
  startPct: number,
  endPct: number,
): string[] {
  if (fechas.length === 0) return []
  const last = fechas.length - 1
  const start = Math.max(0, Math.round((startPct / 100) * last))
  const end = Math.min(last, Math.round((endPct / 100) * last))
  return fechas.slice(start, Math.max(start, end) + 1)
}

export { clipMandatosToFechas } from '@/features/gobierno/lib/mandatos'
