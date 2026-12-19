import { useMemo } from 'react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  MapDetailKpi,
  MapDetailKpiGrid,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import {
  formatFiscalValue,
  isPercentMeasure,
  measureValue,
  serieMeasurePoints,
  trimestreNote,
} from '@/features/territorio/lib/ejecucion-provincial'
import type {
  EjecucionProvinciaYear,
  EjecucionSerie,
  MedidaFiscal,
  UnidadCuenta,
} from '@/types/ejecucion-provincial'

interface EjecucionDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  unitId: string | null
  unitName: string
  anio: number | null
  trimestre: number | null
  snapshot: EjecucionProvinciaYear | null
  serie: EjecucionSerie | undefined
  serieLoading: boolean
  serieError: boolean
  medida: MedidaFiscal
  unidad: UnidadCuenta
  cerYear: number | null
  cerRef: number | null
  cerMap: Map<number, number>
}

export function EjecucionDetalleSheet({
  open,
  onOpenChange,
  unitId,
  unitName,
  anio,
  trimestre,
  snapshot,
  serie,
  serieLoading,
  serieError,
  medida,
  unidad,
  cerYear,
  cerRef,
  cerMap,
}: EjecucionDetalleSheetProps) {
  const partial = trimestreNote(trimestre ?? undefined)

  const kpis = useMemo(() => {
    if (!snapshot) return []
    const convert = (field: MedidaFiscal) =>
      measureValue(snapshot, field, unidad === 'perCapita' ? 'nominal' : unidad, {
        cerYear,
        cerRef,
      })
    const perCapita = (field: MedidaFiscal) =>
      measureValue(snapshot, field, 'perCapita', { cerYear, cerRef })
    return [
      {
        label: 'Ingresos totales',
        value: formatFiscalValue(
          convert('ingresosTotales'),
          'ingresosTotales',
          unidad === 'perCapita' ? 'nominal' : unidad,
        ),
      },
      {
        label: 'Gastos totales',
        value: formatFiscalValue(
          convert('gastosTotales'),
          'gastosTotales',
          unidad === 'perCapita' ? 'nominal' : unidad,
        ),
      },
      {
        label: 'Resultado financiero',
        value: formatFiscalValue(
          convert('resultadoFinanciero'),
          'resultadoFinanciero',
          unidad === 'perCapita' ? 'nominal' : unidad,
        ),
      },
      {
        label: 'Resultado primario',
        value: formatFiscalValue(
          convert('resultadoPrimario'),
          'resultadoPrimario',
          unidad === 'perCapita' ? 'nominal' : unidad,
        ),
      },
      {
        label: 'Ingresos por habitante',
        value: formatFiscalValue(
          perCapita('ingresosTotales'),
          'ingresosTotales',
          'perCapita',
        ),
      },
      {
        label: 'Gastos por habitante',
        value: formatFiscalValue(
          perCapita('gastosTotales'),
          'gastosTotales',
          'perCapita',
        ),
      },
    ]
  }, [snapshot, unidad, cerYear, cerRef])

  const evolutionPoints = useMemo(
    () => serieMeasurePoints(serie, medida, unidad, cerMap, cerRef),
    [serie, medida, unidad, cerMap, cerRef],
  )

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={unitName}
      dataSlot="ejecucion-detalle-sheet"
      description={
        <>
          {anio ?? '—'}
          {partial ? ` · ${partial}` : ''} · ArgentinaDatos
          {unitId ? ` · ID ${unitId}` : ''}
        </>
      }
    >
      {snapshot == null ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          No hay ejecución para esta jurisdicción en el año seleccionado.
        </p>
      ) : (
        <MapDetailKpiGrid columns={2}>
          {kpis.map((kpi) => (
            <MapDetailKpi key={kpi.label} label={kpi.label} value={kpi.value} />
          ))}
        </MapDetailKpiGrid>
      )}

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
                id: 'evolucion-fiscal',
                name: unitName,
                type: 'line',
                data: evolutionPoints,
                showSymbol: true,
              },
            ]}
            height={220}
            xAxisYearLabels
            formatValue={(value) => formatFiscalValue(value, medida, unidad)}
          />
        )}
        {isPercentMeasure(medida) ? (
          <p className="text-muted-foreground font-mono text-[10px]">
            La serie muestra el resultado como porcentaje de los ingresos totales de cada
            año.
          </p>
        ) : null}
      </section>
    </MapUnitDetailSheet>
  )
}
