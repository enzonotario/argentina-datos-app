import { Button } from '@/components/ui/button'
import { downloadCsv, downloadJson } from '@/features/datasets/lib/csv'
import type { DatasetRow } from '@/features/datasets/catalog'

interface DatasetDownloadButtonsProps {
  id: string
  rows: DatasetRow[]
  disabled?: boolean
}

export function DatasetDownloadButtons({ id, rows, disabled }: DatasetDownloadButtonsProps) {
  const empty = disabled || rows.length === 0
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="xs"
        disabled={empty}
        className="font-mono text-[10px] uppercase"
        onClick={() => downloadCsv(`${id}.csv`, rows)}
      >
        Descargar CSV
      </Button>
      <Button
        type="button"
        variant="outline"
        size="xs"
        disabled={empty}
        className="font-mono text-[10px] uppercase"
        onClick={() => downloadJson(`${id}.json`, rows)}
      >
        Descargar JSON
      </Button>
    </div>
  )
}
