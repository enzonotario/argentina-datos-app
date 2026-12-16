import { Button } from '@/components/ui/button'
import { downloadCsv } from '@/features/economia/lib/csv'

interface DownloadCsvButtonProps {
  filename: string
  rows: Array<Record<string, string | number | null | undefined>>
  disabled?: boolean
}

export function DownloadCsvButton({ filename, rows, disabled }: DownloadCsvButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="xs"
      disabled={disabled || rows.length === 0}
      onClick={() => downloadCsv(filename, rows)}
      className="font-mono text-[10px] uppercase"
    >
      Descargar CSV
    </Button>
  )
}
