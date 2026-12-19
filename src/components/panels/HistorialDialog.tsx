import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { DataSourceBadge } from '@/components/metadata/DataSourceBadge'
import { LastUpdated } from '@/components/metadata/LastUpdated'
import type { PanelSource } from '@/components/panels/DashboardPanel'
import { downloadCsv } from '@/features/economia/lib/csv'

const MOBILE_QUERY = '(max-width: 767px)'

function useIsMobile(): boolean {
  const [mobile, setMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(MOBILE_QUERY).matches : false,
  )

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY)
    const onChange = () => setMobile(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return mobile
}

interface HistorialDialogProps {
  title?: string
  triggerLabel?: string
  children: ReactNode
  csvFilename?: string
  csvRows?: Array<Record<string, string | number | null | undefined>>
  sources?: PanelSource[]
  sourceName?: string
  sourceUrl?: string
  updatedAt?: string | Date
  updatedAtLabel?: string
  updatedAtShowTime?: boolean
  updatedAtPattern?: string
}

export function HistorialDialog({
  title = 'Historial',
  triggerLabel = 'Ver historial',
  children,
  csvFilename,
  csvRows,
  sources,
  sourceName,
  sourceUrl,
  updatedAt,
  updatedAtLabel,
  updatedAtShowTime,
  updatedAtPattern,
}: HistorialDialogProps) {
  const [open, setOpen] = useState(false)
  const mobile = useIsMobile()
  const badgeSources = useMemo(
    () =>
      sources && sources.length > 0
        ? sources
        : sourceName
          ? [{ name: sourceName, url: sourceUrl }]
          : [],
    [sources, sourceName, sourceUrl],
  )
  const showCsv = Boolean(csvFilename && csvRows)
  const showFooter = badgeSources.length > 0 || Boolean(updatedAt)
  const Title = mobile ? SheetTitle : DialogTitle
  const Description = mobile ? SheetDescription : DialogDescription

  const trigger = (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      className="font-mono text-[10px] uppercase"
      onClick={() => setOpen(true)}
    >
      {triggerLabel}
    </Button>
  )

  const body = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-start justify-between gap-2 border-b px-3 py-2 pr-10">
        <div className="min-w-0">
          <Title className="font-mono text-[11px] tracking-wider uppercase">
            {title}
          </Title>
          <Description className="sr-only">Tabla completa de la serie</Description>
        </div>
        {showCsv ? (
          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={!csvRows || csvRows.length === 0}
            onClick={() => {
              if (csvFilename && csvRows) downloadCsv(csvFilename, csvRows)
            }}
            className="font-mono text-[10px] uppercase"
          >
            Descargar CSV
          </Button>
        ) : null}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
      {showFooter ? (
        <footer className="text-muted-foreground flex items-center justify-between gap-2 border-t px-3 py-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-1">
            {badgeSources.length > 0 ? (
              badgeSources.map((s) => (
                <DataSourceBadge key={s.name} name={s.name} url={s.url} />
              ))
            ) : (
              <span />
            )}
          </div>
          {updatedAt ? (
            <LastUpdated
              date={updatedAt}
              label={updatedAtLabel}
              showTime={updatedAtShowTime}
              pattern={updatedAtPattern}
            />
          ) : null}
        </footer>
      ) : null}
    </div>
  )

  return (
    <>
      {trigger}
      {mobile ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="bottom"
            className="h-dvh max-h-dvh w-full max-w-none gap-0 rounded-none p-0 data-[side=bottom]:h-dvh data-[side=bottom]:max-h-dvh"
          >
            {body}
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent
            className="flex h-[min(90dvh,44rem)] w-full max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl"
            showCloseButton
          >
            {body}
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
