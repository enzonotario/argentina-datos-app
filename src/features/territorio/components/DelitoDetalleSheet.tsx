import { useMemo, useState } from 'react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  MapDetailKpi,
  MapDetailKpiGrid,
  MapUnitDetailSheet,
  mapSelectClassName,
} from '@/components/map-explorer'
import { MetricChange } from '@/components/metrics/MetricChange'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { DelitoTiposBarChart } from '@/features/territorio/components/DelitoTiposBarChart'
import {
  formatRatioChange,
  rankingTipos,
  ratioChange,
  serieMetricPoints,
  truncateLabel,
  type DelitoUnidadSnapshot,
} from '@/features/territorio/lib/delitos'
import { formatNumber } from '@/lib/format'
import {
  DELITO_TIPO_HOMICIDIOS,
  DELITO_TIPO_TODOS,
  type DelitoMetrica,
  type DelitoSerie,
  type DelitoTipo,
  type DelitosLevel,
} from '@/types/seguridad'

interface DelitoDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  level: DelitosLevel
  unitId: string | null
  unitName: string
  provinceName: string
  anio: number | null
  snapshot: DelitoUnidadSnapshot | null
  previous: DelitoUnidadSnapshot | null
  tipos: DelitoTipo[] | undefined
  serie: DelitoSerie | undefined
  serieLoading: boolean
  serieError: boolean
}

function formatKpi(value: number | null, metrica: DelitoMetrica): string {
  if (value == null || !Number.isFinite(value)) return '—'
  if (metrica === 'tasa') {
    return formatNumber(value, { maximumFractionDigits: 1 })
  }
  return formatNumber(value, { maximumFractionDigits: 0 })
}

export function DelitoDetalleSheet({
  open,
  onOpenChange,
  level,
  unitId,
  unitName,
  provinceName,
  anio,
  snapshot,
  previous,
  tipos,
  serie,
  serieLoading,
  serieError,
}: DelitoDetalleSheetProps) {
  const [rankingMetric, setRankingMetric] = useState<'hechos' | 'victimas'>('hechos')
  const [evolucionTipo, setEvolucionTipo] = useState(DELITO_TIPO_HOMICIDIOS)
  const [evolucionMetric, setEvolucionMetric] = useState<DelitoMetrica>('hechos')

  const title =
    level === 'departamentos' && provinceName ? `${unitName}, ${provinceName}` : unitName

  const rankingRows = useMemo(() => {
    if (!snapshot) return []
    return rankingTipos(snapshot.tipos, tipos, rankingMetric, 10)
  }, [snapshot, tipos, rankingMetric])

  const evolutionPoints = useMemo(
    () => serieMetricPoints(serie, evolucionTipo, evolucionMetric),
    [serie, evolucionTipo, evolucionMetric],
  )

  const kpis: {
    label: string
    shortLabel: string
    metrica: DelitoMetrica
    value: number | null
    previous: number | null
  }[] = [
    {
      label: 'Hechos',
      shortLabel: 'Hechos',
      metrica: 'hechos',
      value: snapshot?.total.hechos ?? null,
      previous: previous?.total.hechos ?? null,
    },
    {
      label: 'Víctimas',
      shortLabel: 'Víctimas',
      metrica: 'victimas',
      value: snapshot?.total.victimas ?? null,
      previous: previous?.total.victimas ?? null,
    },
    {
      label: 'Tasa cada 100.000 hab.',
      shortLabel: 'Tasa / 100.000',
      metrica: 'tasa',
      value: snapshot?.total.tasa ?? null,
      previous: previous?.total.tasa ?? null,
    },
  ]

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      dataSlot="delito-detalle-sheet"
      description={
        <>
          {anio ?? '—'} · ArgentinaDatos
          {unitId ? ` · ID ${unitId}` : ''}
        </>
      }
    >
      <MapDetailKpiGrid columns={3}>
        {kpis.map((kpi) => {
          const change = ratioChange(kpi.value, kpi.previous)
          return (
            <MapDetailKpi
              key={kpi.label}
              label={kpi.shortLabel}
              title={kpi.label}
              value={formatKpi(kpi.value, kpi.metrica)}
            >
              {typeof change === 'number' ? (
                <div className="mt-1">
                  <MetricChange
                    value={change}
                    invert
                    formatted={formatRatioChange(change)}
                  />
                </div>
              ) : null}
              {anio != null && previous ? (
                <div className="text-muted-foreground mt-1 font-mono text-[10px]">
                  vs {anio - 1}
                </div>
              ) : null}
            </MapDetailKpi>
          )
        })}
      </MapDetailKpiGrid>

      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-tight">Principales delitos</h3>
          <div className="flex gap-1">
            {(
              [
                { id: 'hechos', label: 'Hechos' },
                { id: 'victimas', label: 'Víctimas' },
              ] as const
            ).map((tab) => (
              <Button
                key={tab.id}
                type="button"
                size="xs"
                variant={rankingMetric === tab.id ? 'default' : 'outline'}
                className="font-mono text-[10px] uppercase"
                onClick={() => setRankingMetric(tab.id)}
              >
                {tab.label}
              </Button>
            ))}
          </div>
        </div>
        {rankingRows.length === 0 ? (
          <p className="text-muted-foreground font-mono text-[11px]">
            {rankingMetric === 'victimas'
              ? 'No hay víctimas por tipo para este año.'
              : 'No hay delitos para este año.'}
          </p>
        ) : (
          <>
            <DelitoTiposBarChart
              rows={rankingRows}
              valueLabel={rankingMetric === 'victimas' ? 'Víctimas' : 'Hechos'}
              height={240}
            />
            <ul className="space-y-0.5">
              {rankingRows.map((row) => (
                <li
                  key={row.id}
                  className="flex min-w-0 items-baseline justify-between gap-2 font-mono text-[10px]"
                >
                  <Tooltip>
                    <TooltipTrigger className="text-muted-foreground min-w-0 truncate text-left">
                      {truncateLabel(row.nombre, 42)}
                    </TooltipTrigger>
                    <TooltipContent>{row.nombre}</TooltipContent>
                  </Tooltip>
                  <span className="shrink-0 tabular-nums">
                    {formatNumber(row.value, { maximumFractionDigits: 0 })}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="space-y-2 pb-4">
        <h3 className="text-xs font-semibold tracking-tight">Evolución</h3>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-muted-foreground flex min-w-0 flex-1 flex-col gap-1 font-mono text-[10px] uppercase">
            Tipo de delito
            <select
              className={mapSelectClassName}
              value={evolucionTipo}
              onChange={(e) => setEvolucionTipo(e.target.value)}
            >
              <option value={DELITO_TIPO_HOMICIDIOS}>Homicidios dolosos</option>
              <option value={DELITO_TIPO_TODOS}>Todos los delitos</option>
              {(tipos ?? [])
                .filter((tipo) => tipo.id !== DELITO_TIPO_HOMICIDIOS)
                .map((tipo) => (
                  <option key={tipo.id} value={tipo.id}>
                    {tipo.nombre}
                  </option>
                ))}
            </select>
          </label>
          <label className="text-muted-foreground flex flex-col gap-1 font-mono text-[10px] uppercase">
            Métrica
            <select
              className={mapSelectClassName}
              value={evolucionMetric}
              onChange={(e) => setEvolucionMetric(e.target.value as DelitoMetrica)}
            >
              <option value="hechos">Hechos</option>
              <option value="victimas">Víctimas</option>
              <option value="tasa">Tasa cada 100.000 hab.</option>
            </select>
          </label>
        </div>
        {serieLoading && evolutionPoints.length === 0 ? (
          <p className="text-muted-foreground font-mono text-[11px]">Cargando serie…</p>
        ) : serieError ? (
          <p className="text-muted-foreground font-mono text-[11px]">
            No se pudo cargar la serie de esta unidad.
          </p>
        ) : evolutionPoints.length === 0 ? (
          <p className="text-muted-foreground font-mono text-[11px]">
            No hay serie para la métrica seleccionada.
          </p>
        ) : (
          <TimeSeriesChart
            series={[
              {
                id: 'evolucion',
                name: title,
                type: 'line',
                data: evolutionPoints,
                showSymbol: true,
              },
            ]}
            height={220}
            xAxisYearLabels
            formatValue={(value) =>
              evolucionMetric === 'tasa'
                ? formatNumber(value, { maximumFractionDigits: 1 })
                : formatNumber(value, { maximumFractionDigits: 0 })
            }
          />
        )}
      </section>
    </MapUnitDetailSheet>
  )
}
