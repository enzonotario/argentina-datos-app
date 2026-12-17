import { useMemo, useState, type ReactNode } from 'react'
import { Layers, Percent } from 'lucide-react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { KpiSlot } from '@/features/economia/components/KpiSlot'
import { TasasReferenciaPanel } from '@/features/economia/components/TasasReferenciaPanel'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { filterByRange } from '@/features/economia/lib/range'
import { useBcraMonetarioBundle } from '@/hooks/economia'
import { formatDate, formatMillionScale } from '@/lib/format'
import {
  BCRA_MONETARIA_KEYS,
  BCRA_MONETARIA_VARS,
  BCRA_POLITICA_MONETARIA_ID,
  ECONOMIA_ENDPOINTS,
  ECONOMIA_SOURCES,
} from '@/services/economia'
import type { BcraMonetariaKey, ChartRange } from '@/types/economia'
import { CHART_RANGES } from '@/types/economia'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'

function spark(
  points: Array<{ date: string; value: number }>,
  n = 24,
): Array<{ date: string; value: number }> {
  return points.slice(-n)
}

function lastPoint(series: { fecha: string; valor: number }[] | undefined) {
  if (!series?.length) return null
  return series[series.length - 1]!
}

const RATE_KEYS: BcraMonetariaKey[] = ['badlar', 'tamar', 'depositos30d']
const INDEX_KEYS: BcraMonetariaKey[] = ['cer', 'uva']
const STOCK_KEYS: BcraMonetariaKey[] = ['baseMonetaria', 'depositos', 'prestamos']
const STOCKISH = new Set<BcraMonetariaKey>(STOCK_KEYS)

export function MonetarioPage() {
  const [range, setRange] = useState<ChartRange>('1A')
  const { byKey, isLoading, isError } = useBcraMonetarioBundle()

  const seriesFor = (
    key: BcraMonetariaKey,
    name: string,
    type: 'line' | 'area' = 'line',
  ) => {
    const q = byKey[key]
    const data = filterByRange(q.data ?? [], range).map((p) => ({
      date: p.fecha,
      value: p.valor,
    }))
    return [{ id: key, name, type, data }]
  }

  const rateSeries = useMemo(() => {
    return RATE_KEYS.map((key) => {
      const meta = BCRA_MONETARIA_VARS[key]
      const q = byKey[key]
      return {
        id: key,
        name: meta.shortLabel,
        type: 'line' as const,
        data: filterByRange(q.data ?? [], range).map((p) => ({
          date: p.fecha,
          value: p.valor,
        })),
      }
    })
  }, [byKey, range])

  const indexSeries = useMemo(() => {
    return INDEX_KEYS.map((key) => {
      const meta = BCRA_MONETARIA_VARS[key]
      const q = byKey[key]
      return {
        id: key,
        name: meta.shortLabel,
        type: 'line' as const,
        data: filterByRange(q.data ?? [], range).map((p) => ({
          date: p.fecha,
          value: p.valor,
        })),
      }
    })
  }, [byKey, range])

  const newestDate = useMemo(() => {
    let best: string | null = null
    for (const key of BCRA_MONETARIA_KEYS) {
      const last = lastPoint(byKey[key].data)
      if (last && (best == null || last.fecha > best)) best = last.fecha
    }
    return best
  }, [byKey])

  const kpi = (key: BcraMonetariaKey, span: number): ReactNode => {
    const meta = BCRA_MONETARIA_VARS[key]
    const q = byKey[key]
    const last = lastPoint(q.data)
    return (
      <DashboardCell key={key} span={span}>
        <KpiSlot
          label={meta.shortLabel}
          loading={q.isLoading}
          error={q.isError}
          value={last?.valor}
          format={STOCKISH.has(key) ? 'millionScale' : 'number'}
          unit={meta.unit}
          sparkline={spark(
            (q.data ?? []).map((p) => ({
              date: p.fecha,
              value: p.valor,
            })),
          )}
          asOf={last?.fecha}
          footer={last ? formatDate(last.fecha) : '—'}
          sources={[
            {
              name: ECONOMIA_SOURCES.monetario.agency,
              url: ECONOMIA_ENDPOINTS.bcraMonetaria(meta.id),
            },
          ]}
        />
      </DashboardCell>
    )
  }

  const stockPanel = (key: BcraMonetariaKey) => {
    const meta = BCRA_MONETARIA_VARS[key]
    const q = byKey[key]
    const series = seriesFor(key, meta.label, 'area')
    return (
      <DashboardPanel
        title={meta.label}
        description={`BCRA variable ${meta.id} · millones de ${meta.unit}`}
        loading={q.isLoading}
        error={q.isError ? `No se pudo cargar ${meta.shortLabel}` : null}
        empty={!q.isLoading && !q.isError && series[0]!.data.length === 0}
        sourceName={ECONOMIA_SOURCES.monetario.agency}
        sourceUrl={ECONOMIA_ENDPOINTS.bcraMonetaria(meta.id)}
        updatedAt={lastPoint(q.data)?.fecha}
      >
        <TimeSeriesChart
          series={series}
          height={220}
          showLegend={false}
          formatValue={formatMillionScale}
        />
      </DashboardPanel>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Monetario y tasas</h1>
          <p className="text-muted-foreground text-xs">
            <GlossaryText text="BCRA Estadísticas Monetarias v4 · base, tasas, CER/UVA, depósitos y préstamos." />
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedTabs
          tabs={CHART_RANGES}
          value={range}
          onChange={(id) => setRange(id as ChartRange)}
          aria-label="Rango"
        />
        <a
          href={ECONOMIA_ENDPOINTS.bcraMonetarias}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
        >
          API raw
        </a>
      </div>

      <div className="flex flex-col gap-6">
        <DashboardSection
          title="Tasas"
          description="BADLAR, TAMAR y depósitos a 30 días en TNA, más CER y UVA."
          icon={Percent}
          tone="savings"
        >
          <DashboardGrid>
            <DashboardRow>
              <DashboardCell span={5}>
                <TasasReferenciaPanel actions={null} chartHeight={220} />
              </DashboardCell>
              <DashboardCell span={7}>
                <DashboardPanel
                  title="Tasas"
                  description="BADLAR · TAMAR · depósitos 30d (% TNA)"
                  loading={RATE_KEYS.some((k) => byKey[k].isLoading)}
                  error={
                    RATE_KEYS.some((k) => byKey[k].isError)
                      ? 'No se pudieron cargar tasas BCRA'
                      : null
                  }
                  empty={
                    !RATE_KEYS.some((k) => byKey[k].isLoading) &&
                    !RATE_KEYS.some((k) => byKey[k].isError) &&
                    rateSeries.every((s) => s.data.length === 0)
                  }
                  sourceName={ECONOMIA_SOURCES.monetario.agency}
                  sourceUrl={ECONOMIA_SOURCES.monetario.url}
                  updatedAt={newestDate ?? undefined}
                >
                  <TimeSeriesChart series={rateSeries} height={220} />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              {RATE_KEYS.map((key) => kpi(key, 4))}
            </DashboardRow>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              {INDEX_KEYS.map((key) => kpi(key, 6))}
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={12}>
                <DashboardPanel
                  title="CER y UVA"
                  description={`CER id ${BCRA_MONETARIA_VARS.cer.id} · UVA id ${BCRA_MONETARIA_VARS.uva.id}`}
                  loading={INDEX_KEYS.some((k) => byKey[k].isLoading)}
                  error={
                    INDEX_KEYS.some((k) => byKey[k].isError)
                      ? 'No se pudieron cargar CER/UVA'
                      : null
                  }
                  empty={
                    !INDEX_KEYS.some((k) => byKey[k].isLoading) &&
                    !INDEX_KEYS.some((k) => byKey[k].isError) &&
                    indexSeries.every((s) => s.data.length === 0)
                  }
                  sourceName={ECONOMIA_SOURCES.monetario.agency}
                  sourceUrl={ECONOMIA_SOURCES.monetario.url}
                  updatedAt={newestDate ?? undefined}
                >
                  <TimeSeriesChart series={indexSeries} height={240} />
                </DashboardPanel>
              </DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>

        <DashboardSection
          title="Agregados / stocks"
          description="Base monetaria, depósitos y préstamos del BCRA, en millones de pesos."
          icon={Layers}
          tone="activity"
        >
          <DashboardGrid>
            <DashboardRow height={KPI_ROW_HEIGHT}>
              {STOCK_KEYS.map((key) => kpi(key, 4))}
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={12}>{stockPanel('baseMonetaria')}</DashboardCell>
            </DashboardRow>
            <DashboardRow>
              <DashboardCell span={6}>{stockPanel('depositos')}</DashboardCell>
              <DashboardCell span={6}>{stockPanel('prestamos')}</DashboardCell>
            </DashboardRow>
          </DashboardGrid>
        </DashboardSection>
      </div>

      <SourceMetaBlock
        meta={{
          ...ECONOMIA_SOURCES.monetario,
          lastDataDate: newestDate,
          unit: 'mixto (millones ARS / % / índice)',
        }}
      />

      {isLoading || isError ? null : (
        <p className="text-muted-foreground font-mono text-[10px]">
          Nota: la tasa de política monetaria (id {BCRA_POLITICA_MONETARIA_ID}) dejó de
          publicarse (última obs. 10/07/2025) y ya no figura en KPIs/tasas. Valores
          monetarios en escala de millones de ARS (B = billones de pesos).
        </p>
      )}
    </div>
  )
}
