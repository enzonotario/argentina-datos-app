import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { XIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { useMapIsMobile } from '@/components/map-explorer/use-map-is-mobile'
import { cn } from '@/lib/utils'

export function MapUnitDetailSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  dataSlot = 'map-unit-detail-sheet',
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  dataSlot?: string
}) {
  const mobile = useMapIsMobile()

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Popup
          data-slot={dataSlot}
          className={cn(
            'bg-popover text-popover-foreground ring-foreground/10 fixed z-50 flex max-w-[100vw] flex-col overflow-hidden shadow-lg ring-1 outline-none',
            mobile
              ? 'inset-x-0 bottom-0 max-h-[88svh] w-full rounded-t-xl'
              : 'top-0 right-0 h-svh w-[480px] border-l',
          )}
        >
          <div className="border-border flex items-start justify-between gap-3 border-b px-4 py-3">
            <div className="min-w-0">
              <DialogPrimitive.Title className="truncate text-sm font-semibold tracking-tight">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="text-muted-foreground mt-0.5 font-mono text-[10px]">
                  {description}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">
                  Detalle de la unidad seleccionada
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0"
                />
              }
            >
              <XIcon />
              <span className="sr-only">Cerrar</span>
            </DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-auto px-4 py-3">
            {children}
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export function MapDetailKpiGrid({
  children,
  columns = 2,
}: {
  children: ReactNode
  columns?: 1 | 2 | 3
}) {
  const mobile = useMapIsMobile()
  return (
    <div
      className={cn(
        'grid gap-2',
        mobile || columns === 1
          ? 'grid-cols-1'
          : columns === 3
            ? 'grid-cols-3'
            : 'grid-cols-2',
      )}
    >
      {children}
    </div>
  )
}

export function MapDetailKpi({
  label,
  value,
  title,
  children,
}: {
  label: string
  value: ReactNode
  title?: string
  children?: ReactNode
}) {
  return (
    <div
      className="border-border bg-panel min-w-0 rounded-sm border p-2"
      title={title ?? label}
    >
      <div className="text-muted-foreground truncate font-mono text-[10px] tracking-wider uppercase">
        {label}
      </div>
      <div className="mt-1 font-mono text-sm tabular-nums">{value}</div>
      {children}
    </div>
  )
}
