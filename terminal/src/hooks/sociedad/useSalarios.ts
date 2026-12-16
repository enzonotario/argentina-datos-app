import { useQuery } from '@tanstack/react-query'
import { fetchRipte, fetchSalarioReal, fetchSalarios } from '@/services/sociedad'
import { STALE_MONTHLY } from '@/hooks/sociedad/stale'

export function useSalarios() {
  return useQuery({
    queryKey: ['sociedad', 'salarios'],
    queryFn: fetchSalarios,
    staleTime: STALE_MONTHLY,
  })
}

export function useRipte() {
  return useQuery({
    queryKey: ['sociedad', 'ripte'],
    queryFn: fetchRipte,
    staleTime: STALE_MONTHLY,
  })
}

export function useSalarioReal() {
  return useQuery({
    queryKey: ['sociedad', 'salario-real'],
    queryFn: fetchSalarioReal,
    staleTime: STALE_MONTHLY,
  })
}
