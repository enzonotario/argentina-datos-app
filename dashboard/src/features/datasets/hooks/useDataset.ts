import { useQuery } from '@tanstack/react-query'
import { getDataset, type DatasetDefinition, type DatasetRow } from '@/features/datasets/catalog'

const STALE_MS = 1000 * 60 * 30

export function useDatasetRows(dataset: DatasetDefinition | undefined) {
  return useQuery<DatasetRow[]>({
    queryKey: ['datasets', 'rows', dataset?.id],
    queryFn: () => {
      if (!dataset) return Promise.resolve([])
      return dataset.fetcher()
    },
    enabled: Boolean(dataset),
    staleTime: STALE_MS,
  })
}

export function useDatasetById(id: string | undefined) {
  const dataset = id ? getDataset(id) : undefined
  const query = useDatasetRows(dataset)
  return { dataset, ...query }
}
