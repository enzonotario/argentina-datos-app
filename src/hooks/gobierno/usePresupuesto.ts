import { useQuery } from '@tanstack/react-query'
import {
  fetchPresupuestoEjecucion,
  fetchPresupuestoFinalidad,
} from '@/services/presupuesto'

const STALE_ANNUAL = 7 * 24 * 60 * 60 * 1000

export function usePresupuestoEjecucion() {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'ejecucion'],
    queryFn: fetchPresupuestoEjecucion,
    staleTime: STALE_ANNUAL,
  })
}

export function usePresupuestoFinalidad() {
  return useQuery({
    queryKey: ['finanzas', 'presupuesto', 'finalidad'],
    queryFn: fetchPresupuestoFinalidad,
    staleTime: STALE_ANNUAL,
  })
}
