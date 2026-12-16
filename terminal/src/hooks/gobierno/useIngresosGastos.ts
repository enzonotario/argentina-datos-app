import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  computeFiscalFlowSnapshot,
  fetchFiscalFlowRaw,
  FISCAL_FLOW_STALE_MS,
  PIB_NOMINAL_SERIES_ID,
} from '@/services/ingresos-gastos'
import { GOBIERNO_SOURCES } from '@/services/gobierno'
import type { FiscalFlowSnapshot } from '@/types/gobierno'

type FlowView = FiscalFlowSnapshot & {
  source: typeof GOBIERNO_SOURCES.fiscal
  cclSource: { name: string; url: string }
}

export function useIngresosGastos(endYm?: string | null) {
  const raw = useQuery({
    queryKey: ['gobierno', 'fiscal', 'ingresos-gastos', 'raw', PIB_NOMINAL_SERIES_ID],
    queryFn: fetchFiscalFlowRaw,
    staleTime: FISCAL_FLOW_STALE_MS,
  })

  const computed = useMemo(() => {
    if (!raw.data) return { data: undefined as FlowView | undefined, error: null as Error | null }
    try {
      const ends = raw.data.availableEnds
      if (ends.length === 0) {
        return {
          data: undefined,
          error: new Error('No hay ventanas IMIG de 12 meses completas'),
        }
      }
      const end = endYm && ends.includes(endYm) ? endYm : ends[ends.length - 1]!
      const snapshot = computeFiscalFlowSnapshot(
        raw.data.maps,
        raw.data.cclByMonth,
        ends,
        end,
      )
      return {
        data: {
          ...snapshot,
          source: GOBIERNO_SOURCES.fiscal,
          cclSource: {
            name: 'ArgentinaDatos',
            url: 'https://api.argentinadatos.com/v1/cotizaciones/dolares/contadoconliqui',
          },
        } satisfies FlowView,
        error: null,
      }
    } catch (e) {
      return {
        data: undefined,
        error: e instanceof Error ? e : new Error(String(e)),
      }
    }
  }, [raw.data, endYm])

  const isError = raw.isError || Boolean(computed.error)
  const error = raw.error ?? computed.error

  return {
    ...raw,
    data: computed.data,
    isLoading: raw.isLoading,
    isError,
    error,
  }
}
