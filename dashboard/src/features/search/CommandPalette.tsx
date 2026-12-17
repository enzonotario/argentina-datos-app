import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ChartColumn, Database, Gauge, LayoutGrid, Search } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import {
  hrefFor,
  type SearchEntry,
  type SearchKind,
} from '@/features/search/search-index'
import { searchEntries } from '@/features/search/match'
import { cn } from '@/lib/utils'

const GROUPS: Record<SearchKind, { label: string; icon: typeof Search }> = {
  page: { label: 'Páginas', icon: LayoutGrid },
  panel: { label: 'Paneles / gráficos', icon: ChartColumn },
  card: { label: 'Indicadores', icon: Gauge },
  dataset: { label: 'Datasets', icon: Database },
}

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate()
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [sessionOpen, setSessionOpen] = useState(open)
  if (open !== sessionOpen) {
    setSessionOpen(open)
    if (open) {
      setQuery('')
      setActive(0)
    }
  }
  const results = useMemo(() => searchEntries(query), [query])
  const safeActive = results.length === 0 ? 0 : Math.min(active, results.length - 1)
  const activeId = results.length > 0 ? `${listId}-option-${safeActive}` : undefined

  useEffect(() => {
    if (!open) return
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus())
    return () => window.cancelAnimationFrame(frame)
  }, [open])

  useEffect(() => {
    if (!open) return
    const option = document.getElementById(`${listId}-option-${safeActive}`)
    option?.scrollIntoView({ block: 'nearest' })
  }, [listId, open, safeActive, results])

  const choose = (entry: SearchEntry) => {
    const target = hrefFor(entry)
    onOpenChange(false)
    void navigate({
      href: target.href,
      resetScroll: target.resetScroll,
    })
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (results.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => Math.min(results.length - 1, index + 1))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => Math.max(0, index - 1))
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      setActive(0)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      setActive(Math.max(0, results.length - 1))
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const entry = results[safeActive]
      if (entry) choose(entry)
    }
  }

  let previousKind: SearchKind | null = null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        initialFocus={() => inputRef.current}
        className="top-[12vh] flex max-h-[min(32rem,calc(100%-2rem))] w-full max-w-[min(32rem,calc(100%-2rem))] -translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(32rem,calc(100%-2rem))]"
        onKeyDown={onKeyDown}
      >
        <DialogTitle className="sr-only">Buscar</DialogTitle>
        <div className="flex items-center gap-2 border-b px-3">
          <Search className="text-muted-foreground size-3.5 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            placeholder="Buscar…"
            className="placeholder:text-muted-foreground h-10 w-full bg-transparent font-mono text-xs outline-none"
            role="combobox"
            aria-label="Buscar"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={activeId}
            autoComplete="off"
            spellCheck={false}
          />
        </div>

        <div
          id={listId}
          role="listbox"
          aria-label="Resultados"
          className="min-h-0 flex-1 overflow-y-auto py-1"
        >
          {results.length === 0 ? (
            <p className="text-muted-foreground px-3 py-6 text-center font-mono text-xs">
              Sin resultados
            </p>
          ) : (
            results.map((entry, index) => {
              const showGroup = entry.kind !== previousKind
              previousKind = entry.kind
              const group = GROUPS[entry.kind]
              const Icon = group.icon
              const selected = index === safeActive
              return (
                <div key={entry.id}>
                  {showGroup ? (
                    <div className="text-muted-foreground flex items-center gap-1.5 px-3 pt-2 pb-1 font-mono text-[10px] tracking-wider uppercase">
                      <Icon className="size-3" />
                      {group.label}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    id={`${listId}-option-${index}`}
                    role="option"
                    aria-selected={selected}
                    data-search-kind={entry.kind}
                    className={cn(
                      'flex w-full items-baseline gap-2 px-3 py-1.5 text-left',
                      selected && 'bg-muted',
                    )}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => choose(entry)}
                  >
                    <span className="min-w-0 flex-1 truncate text-xs">{entry.title}</span>
                    {entry.section !== entry.title ? (
                      <span className="text-muted-foreground shrink-0 truncate font-mono text-[10px]">
                        {entry.section}
                      </span>
                    ) : null}
                  </button>
                </div>
              )
            })
          )}
        </div>

        <div className="text-muted-foreground flex items-center justify-between border-t px-3 py-1.5 font-mono text-[10px]">
          <span>↑↓ navegar · Enter abrir</span>
          <span>Esc cerrar</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
