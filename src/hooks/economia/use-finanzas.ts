import { useQuery } from '@tanstack/react-query'
import { STALE } from '@/hooks/economia/stale-time'
import {
  fetchBrokerComisiones,
  fetchCauciones,
  fetchCobrosComisiones,
  fetchCotizacionMoneda,
  fetchCotizaciones,
  fetchCriptopesos,
  fetchFal,
  fetchFciCategoria,
  fetchFciFondos,
  fetchFciMercadoHistorico,
  fetchMcp,
  fetchPlazoFijoPrecancelable,
  fetchPrestamosPersonales,
  fetchPrestamosPersonalesBcra,
  fetchRemesas,
} from '@/services/finanzas'
import type { CaucionMoneda, FciCategoria } from '@/types/finanzas'

export function useCotizaciones() {
  return useQuery({
    queryKey: ['economia', 'cotizaciones'],
    queryFn: fetchCotizaciones,
    staleTime: STALE.daily,
  })
}

export function useCotizacionMoneda(moneda: string | null) {
  return useQuery({
    queryKey: ['economia', 'cotizaciones', moneda],
    queryFn: () => fetchCotizacionMoneda(moneda!),
    enabled: Boolean(moneda),
    staleTime: STALE.daily,
  })
}

export function usePlazoFijoPrecancelable() {
  return useQuery({
    queryKey: ['economia', 'ahorro', 'plazo-fijo-precancelable'],
    queryFn: fetchPlazoFijoPrecancelable,
    staleTime: STALE.intraday,
  })
}

export function useCauciones(moneda: CaucionMoneda) {
  return useQuery({
    queryKey: ['economia', 'cauciones', moneda],
    queryFn: () => fetchCauciones(moneda),
    staleTime: STALE.intraday,
  })
}

export function usePrestamosPersonales() {
  return useQuery({
    queryKey: ['economia', 'creditos', 'prestamos-personales'],
    queryFn: fetchPrestamosPersonales,
    staleTime: STALE.daily,
  })
}

export function usePrestamosPersonalesBcra() {
  return useQuery({
    queryKey: ['economia', 'creditos', 'prestamos-personales-bcra'],
    queryFn: fetchPrestamosPersonalesBcra,
    staleTime: STALE.daily,
  })
}

export function useCriptopesos() {
  return useQuery({
    queryKey: ['economia', 'criptopesos'],
    queryFn: fetchCriptopesos,
    staleTime: STALE.daily,
  })
}

export function useRemesas() {
  return useQuery({
    queryKey: ['economia', 'remesas'],
    queryFn: fetchRemesas,
    staleTime: STALE.daily,
  })
}

export function useFciCategoria(categoria: FciCategoria, fecha = 'ultimo') {
  return useQuery({
    queryKey: ['economia', 'fci', 'categoria', categoria, fecha],
    queryFn: () => fetchFciCategoria(categoria, fecha),
    staleTime: STALE.daily,
  })
}

export function useFciMercadoHistorico() {
  return useQuery({
    queryKey: ['economia', 'fci', 'mercado-historico'],
    queryFn: fetchFciMercadoHistorico,
    staleTime: STALE.daily,
  })
}

export function useFciFondos() {
  return useQuery({
    queryKey: ['economia', 'fci', 'fondos'],
    queryFn: fetchFciFondos,
    staleTime: STALE.daily,
  })
}

export function useBrokerComisiones() {
  return useQuery({
    queryKey: ['economia', 'brokers', 'comisiones'],
    queryFn: fetchBrokerComisiones,
    staleTime: STALE.daily,
  })
}

export function useCobrosComisiones() {
  return useQuery({
    queryKey: ['economia', 'cobros', 'comisiones'],
    queryFn: fetchCobrosComisiones,
    staleTime: STALE.daily,
  })
}

export function useFal() {
  return useQuery({
    queryKey: ['economia', 'fal'],
    queryFn: fetchFal,
    staleTime: STALE.daily,
  })
}

export function useMcp() {
  return useQuery({
    queryKey: ['economia', 'mcp'],
    queryFn: fetchMcp,
    staleTime: STALE.daily,
  })
}
