import { useMemo } from 'react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  MapDetailKpi,
  MapDetailKpiGrid,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import {
  convertGastoValue,
  corteNote,
  ejecucionPct,
  formatPresupuestoValue,
  PRESUPUESTO_MILLONES_NOTE,
  serieMeasurePoints,
} from '@/features/gobierno/lib/presupuesto'
import type {
  MedidaGastoNacional,
  PresupuestoProvinciaSerie,
  PresupuestoProvinciaYearRow,
  UnidadPresupuesto,
} from '@/types/presupuesto'

interface GastoNacionalDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  unitId: string | null
  unitName: string
  anio: number | null
  parcial: boolean
  corte?: string
  snapshot: PresupuestoProvinciaYearRow | null
  serie: PresupuestoProvinciaSerie | undefined
  serieLoading: boolean
  serieError: boolean
  medida: MedidaGastoNacional
  unidad: UnidadPresupuesto
  cerYear: number | null
  cerRef: number | null
}

export function GastoNacionalDetalleSheet({
  open,
  onOpenChange,
  unitId,
  unitName,
  anio,
  parcial,
  corte,
  snapshot,
  serie,
  serieLoading,
  serieError,
  medida,
  unidad,
  cerYear,
  cerRef,
}: GastoNacionalDetalleSheetProps) {
  const partial = corteNote(parcial, corte)
  const displayUnidad = medida === 'ejecucionPct' ? 'nominal' : unidad

  const kpis = useMemo(() => {
    if (!snapshot) return []
    const convert = (field: MedidaGastoNacional) =>
      convertGastoValue(snapshot, field, displayUnidad, cerYear, cerRef)
    return [
      {
        label: 'Devengado',
        value: formatPresupuestoValue(convert('devengado'), 'devengado', displayUnidad),
      },
      {
        label: 'Vigente',
        value: formatPresupuestoValue(convert('vigente'), 'vigente', displayUnidad),
      },
      {
        label: 'Presupuestado',
        value: formatPresupuestoValue(
          convert('presupuestado'),
          'presupuestado',
          displayUnidad,
        ),
      },
      {
        label: '% de ejecución',
        value: formatPresupuestoValue(
          ejecucionPct(snapshot.devengado, snapshot.vigente),
          'ejecucionPct',
          'nominal',
        ),
      },
      {
        label: 'Pagado',
        value: formatPresupuestoValue(
          convertGastoValue(
            { ...snapshot, devengado: snapshot.pagado },
            'devengado',
            displayUnidad,
            cerYear,
            cerRef,
          ),
          'devengado',
          displayUnidad,
        ),
      },
      {
        label: 'Por habitante',
        value: formatPresupuestoValue(
          convertGastoValue(snapshot, 'devengado', 'perCapita', cerYear, cerRef),
          'devengado',
          'perCapita',
        ),
      },
    ]
  }, [snapshot, displayUnidad, cerYear, cerRef])

  const evolutionPoints = useMemo(
    () => serieMeasurePoints(serie, medida, displayUnidad, cerRef),
    [serie, medida, displayUnidad, cerRef],
  )

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={unitName}
      dataSlot="gasto-nacional-detalle-sheet"
      description={
        <>
          {anio ?? '—'}
          {partial ? ` · ${partial}` : ''} · ArgentinaDatos
          {unitId ? ` · ID ${unitId}` : ''}
          {medida !== 'ejecucionPct' && unidad !== 'perCapita'
            ? ` · ${PRESUPUESTO_MILLONES_NOTE}`
            : ''}
        </>
      }
    >
      {snapshot == null ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          No hay gasto nacional clasificado para esta jurisdicción en el año seleccionado.
        </p>
      ) : (
        <MapDetailKpiGrid columns={2}>
          {kpis.map((kpi) => (
            <MapDetailKpi key={kpi.label} label={kpi.label} value={kpi.value} />
          ))}
        </MapDetailKpiGrid>
      )}

      {unitId === '02' ? (
        <p className="text-muted-foreground pb-3 font-mono text-[10px]">
          La Ciudad Autónoma de Buenos Aires concentra gasto de la administración central
          y de organismos con sede en CABA. Esos montos no equivalen al gasto en beneficio
          exclusivo de sus residentes.
        </p>
      ) : null}

      <section className="space-y-2 pb-4">
        <h3 className="text-xs font-semibold tracking-tight">Evolución</h3>
        {serieLoading && evolutionPoints.length === 0 ? (
          <p className="text-muted-foreground font-mono text-[11px]">Cargando serie…</p>
        ) : serieError ? (
          <p className="text-muted-foreground font-mono text-[11px]">
            No se pudo cargar la serie de esta provincia.
          </p>
        ) : evolutionPoints.length === 0 ? (
          <p className="text-muted-foreground font-mono text-[11px]">
            No hay serie para la medida seleccionada.
          </p>
        ) : (
          <TimeSeriesChart
            series={[
              {
                id: 'evolucion-gasto-nacional',
                name: unitName,
                type: 'line',
                data: evolutionPoints,
                showSymbol: true,
              },
            ]}
            height={220}
            xAxisYearLabels
            formatValue={(value) => formatPresupuestoValue(value, medida, displayUnidad)}
          />
        )}
      </section>
    </MapUnitDetailSheet>
  )
}
