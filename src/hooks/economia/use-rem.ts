import { useQuery } from '@tanstack/react-query'
import { STALE } from '@/hooks/economia/stale-time'
import {
  fetchRemCatalog,
  fetchRemMes,
  fetchRemUltimo,
  latestRemPeriods,
  REM_SOURCES,
} from '@/services/rem'
import { fetchInflacionMensual } from '@/services/economia'

const REPORTS_TO_COMPARE = 12

export function useRemCatalog() {
  return useQuery({
    queryKey: ['economia', 'rem', 'catalog'],
    queryFn: async () => {
      const paths = await fetchRemCatalog()
      return { paths, source: REM_SOURCES.catalog }
    },
    staleTime: STALE.monthly,
  })
}

export function useRemUltimo() {
  return useQuery({
    queryKey: ['economia', 'rem', 'ultimo'],
    queryFn: async () => {
      const rows = await fetchRemUltimo()
      return {
        rows,
        informe: rows[0]?.informe ?? null,
        fecha: rows[0]?.fecha ?? null,
        source: REM_SOURCES.ultimo,
      }
    },
    staleTime: STALE.monthly,
  })
}

export function useRemMes(year: string | null, month: string | null) {
  return useQuery({
    queryKey: ['economia', 'rem', 'mes', year, month],
    queryFn: async () => {
      const rows = await fetchRemMes(year!, month!)
      return {
        rows,
        informe: rows[0]?.informe ?? null,
        fecha: rows[0]?.fecha ?? null,
        source: REM_SOURCES.mes(year!, month!),
      }
    },
    enabled: Boolean(year && month),
    staleTime: STALE.monthly,
  })
}

export function useRemInflacionExpectativas() {
  return useQuery({
    queryKey: ['economia', 'rem', 'inflacion-expectativas', REPORTS_TO_COMPARE],
    queryFn: async () => {
      const [inflacion, catalog] = await Promise.all([
        fetchInflacionMensual(),
        fetchRemCatalog(),
      ])
      const periods = latestRemPeriods(catalog, REPORTS_TO_COMPARE)
      const reports = await Promise.all(
        periods.map(async (period) => {
          const rows = await fetchRemMes(period.year, period.month)
          return { period, rows }
        }),
      )
      return {
        inflacion,
        reports,
        source: REM_SOURCES.catalog,
        updatedAt: reports.at(-1)?.rows[0]?.fecha ?? inflacion.at(-1)?.fecha,
      }
    },
    staleTime: STALE.monthly,
  })
}
