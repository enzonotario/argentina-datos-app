import { useCallback, useState } from 'react'

export interface MapSelection {
  selectedId: string | null
  open: boolean
  detailOpen: boolean
  select: (id: string) => void
  toggle: (id: string) => void
  close: () => void
  clear: () => void
  onOpenChange: (open: boolean) => void
}

/**
 * Shared selection for map units and ranking rows.
 * Selecting a unit opens the detail sheet; clicking the same unit again closes it.
 */
export function useMapSelection(): MapSelection {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  const select = useCallback((id: string) => {
    setSelectedId(id)
    setOpen(true)
  }, [])

  const close = useCallback(() => {
    setOpen(false)
  }, [])

  const clear = useCallback(() => {
    setSelectedId(null)
    setOpen(false)
  }, [])

  const toggle = useCallback(
    (id: string) => {
      if (selectedId === id && open) {
        setOpen(false)
        return
      }
      setSelectedId(id)
      setOpen(true)
    },
    [open, selectedId],
  )

  const onOpenChange = useCallback((next: boolean) => {
    setOpen(next)
  }, [])

  return {
    selectedId,
    open,
    detailOpen: open && selectedId != null,
    select,
    toggle,
    close,
    clear,
    onOpenChange,
  }
}
