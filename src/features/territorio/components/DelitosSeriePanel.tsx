import { useMemo } from 'react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { formatNumber } from '@/lib/format'
import { delitoMetricValue } from '@/features/territorio/lib/delitos'
import type { DelitoMetrica, DelitosYear } from '@/types/seguridad'

interface DelitosSeriePanelProps {
  unidadNombre: string
  unidadId: string
  years: Array<DelitosYear | undefined>
  tipoId: string
  metrica: DelitoMetrica
  loading: boolean
}

export function DelitosSeriePanel({
  unidadNombre,
  unidadId,
  years,
  tipoId,
  metrica,
  loading,
}: DelitosSeriePanelProps) {
  const points = useMemo(() => {
    const out: { date: string; value: number }[] = []
    for (const year of years) {
      if (!year) continue
      const row = year.unidades.find((u) => u.id === unidadId)
      if (!row) continue
      const value = delitoMetricValue(row, tipoId, metrica)
      if (value == null || !Number.isFinite(value)) continue
      out.push({ date: `${year.anio}-01-01`, value })
    }
    return out.sort((a, b) => a.date.localeCompare(b.date))
  }, [years, unidadId, tipoId, metrica])

  if (loading && points.length === 0) {
    return (
      <p className="text-muted-foreground font-mono text-xs">Cargando serie…</p>
    )
  }

  if (points.length === 0) {
    return (
      <p className="text-muted-foreground font-mono text-xs">
        No hay serie para {unidadNombre} con la métrica actual.
      </p>
    )
  }

  const last = points[points.length - 1]!

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <p className="text-muted-foreground font-mono text-[10px]">
        {unidadNombre} · último {formatNumber(last.value)}
      </p>
      <div className="min-h-0 flex-1">
        <TimeSeriesChart
          series={[
            {
              id: 'serie',
              name: unidadNombre,
              type: 'line',
              data: points,
              showSymbol: true,
            },
          ]}
          height={220}
        />
      </div>
    </div>
  )
}
