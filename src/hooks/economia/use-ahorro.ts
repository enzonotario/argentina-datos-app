import { useQuery } from '@tanstack/react-query'
import {
  fetchCuentasRemuneradasArs,
  fetchCuentasRemuneradasUsd,
  fetchFciComparatasas,
  fetchFciHistorico,
  fetchFciMercadoDinero,
  fetchHipotecariosUva,
  fetchPlazoFijo,
  fetchPlazoFijoUsd,
  fetchPlazoFijoUvaPagoPeriodico,
  fetchRendimientos,
} from '@/services/ahorro'
import { STALE } from '@/hooks/economia/stale-time'

export function usePlazoFijo() {
  return useQuery({
    queryKey: ['economia', 'ahorro', 'plazo-fijo'],
    queryFn: fetchPlazoFijo,
    staleTime: STALE.intraday,
  })
}

export function usePlazoFijoUsd() {
  return useQuery({
    queryKey: ['economia', 'ahorro', 'plazo-fijo-usd'],
    queryFn: fetchPlazoFijoUsd,
    staleTime: STALE.intraday,
  })
}

export function useRendimientos() {
  return useQuery({
    queryKey: ['economia', 'ahorro', 'rendimientos'],
    queryFn: fetchRendimientos,
    staleTime: STALE.daily,
  })
}

export function useCuentasRemuneradasUsd() {
  return useQuery({
    queryKey: ['economia', 'ahorro', 'cuentas-usd'],
    queryFn: fetchCuentasRemuneradasUsd,
    staleTime: STALE.daily,
  })
}

export function useCuentasRemuneradasArs() {
  return useQuery({
    queryKey: ['economia', 'ahorro', 'cuentas-ars'],
    queryFn: fetchCuentasRemuneradasArs,
    staleTime: STALE.daily,
  })
}

export function useFciComparatasas() {
  return useQuery({
    queryKey: ['economia', 'ahorro', 'fci-comparatasas'],
    queryFn: fetchFciComparatasas,
    staleTime: STALE.daily,
  })
}

export function useFciMercadoDinero(fecha: string = 'ultimo') {
  return useQuery({
    queryKey: ['economia', 'ahorro', 'fci-mercado-dinero', fecha],
    queryFn: () => fetchFciMercadoDinero(fecha),
    staleTime: STALE.daily,
  })
}

export function useFciHistorico(slug: string | null) {
  return useQuery({
    queryKey: ['economia', 'ahorro', 'fci-historico', slug],
    queryFn: () => fetchFciHistorico(slug!),
    enabled: Boolean(slug),
    staleTime: STALE.daily,
  })
}

export function useHipotecariosUva() {
  return useQuery({
    queryKey: ['economia', 'ahorro', 'hipotecarios-uva'],
    queryFn: fetchHipotecariosUva,
    staleTime: STALE.daily,
  })
}

export function usePlazoFijoUvaPagoPeriodico() {
  return useQuery({
    queryKey: ['economia', 'ahorro', 'plazo-fijo-uva-pago-periodico'],
    queryFn: fetchPlazoFijoUvaPagoPeriodico,
    staleTime: STALE.daily,
  })
}
