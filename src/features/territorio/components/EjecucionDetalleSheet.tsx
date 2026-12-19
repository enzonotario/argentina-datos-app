import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { XIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { Button } from '@/components/ui/button'
import {
  formatFiscalValue,
  isPercentMeasure,
  measureValue,
  serieMeasurePoints,
  trimestreNote,
} from '@/features/territorio/lib/ejecucion-provincial'
import { cn } from '@/lib/utils'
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

function useIsMobile(breakpoint = 768): boolean {
  const query = `(max-width: ${breakpoint - 1}px)`
  const [mobile, setMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
  )

  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMobile(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])

  return mobile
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
  const mobile = useIsMobile()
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
        value: formatFiscalValue(convert('ingresosTotales'), 'ingresosTotales', unidad === 'perCapita' ? 'nominal' : unidad),
      },
      {
        label: 'Gastos totales',
        value: formatFiscalValue(convert('gastosTotales'), 'gastosTotales', unidad === 'perCapita' ? 'nominal' : unidad),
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
        value: formatFiscalValue(perCapita('ingresosTotales'), 'ingresosTotales', 'perCapita'),
      },
      {
        label: 'Gastos por habitante',
        value: formatFiscalValue(perCapita('gastosTotales'), 'gastosTotales', 'perCapita'),
      },
    ]
  }, [snapshot, unidad, cerYear, cerRef])

  const evolutionPoints = useMemo(
    () => serieMeasurePoints(serie, medida, unidad, cerMap, cerRef),
    [serie, medida, unidad, cerMap, cerRef],
  )

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Popup
          data-slot="ejecucion-detalle-sheet"
          className={cn(
            'bg-popover text-popover-foreground fixed z-50 flex max-w-[100vw] flex-col overflow-hidden shadow-lg ring-1 ring-foreground/10 outline-none',
            mobile
              ? 'inset-x-0 bottom-0 max-h-[88svh] w-full rounded-t-xl'
              : 'top-0 right-0 h-svh w-[480px] border-l',
          )}
        >
          <div className="border-border flex items-start justify-between gap-3 border-b px-4 py-3">
            <div className="min-w-0">
              <DialogPrimitive.Title className="truncate text-sm font-semibold tracking-tight">
                {unitName}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="text-muted-foreground mt-0.5 font-mono text-[10px]">
                {anio ?? '—'}
                {partial ? ` · ${partial}` : ''} · ArgentinaDatos
                {unitId ? ` · ID ${unitId}` : ''}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0"
                />
              }
            >
              <XIcon />
              <span className="sr-only">Cerrar</span>
            </DialogPrimitive.Close>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-auto px-4 py-3">
            {snapshot == null ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay ejecución para esta jurisdicción en el año seleccionado.
              </p>
            ) : (
              <div className={cn('grid gap-2', mobile ? 'grid-cols-1' : 'grid-cols-2')}>
                {kpis.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="border-border bg-panel min-w-0 rounded-sm border p-2"
                    title={kpi.label}
                  >
                    <div className="text-muted-foreground truncate font-mono text-[10px] tracking-wider uppercase">
                      {kpi.label}
                    </div>
                    <div className="mt-1 font-mono text-sm tabular-nums">{kpi.value}</div>
                  </div>
                ))}
              </div>
            )}

            <section className="space-y-2 pb-4">
              <h3 className="text-xs font-semibold tracking-tight">Evolución</h3>
              {serieLoading && evolutionPoints.length === 0 ? (
                <p className="text-muted-foreground font-mono text-[11px]">
                  Cargando serie…
                </p>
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
                  La serie muestra el resultado como porcentaje de los ingresos
                  totales de cada año.
                </p>
              ) : null}
            </section>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
