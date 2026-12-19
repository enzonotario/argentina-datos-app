import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface ComisionDetalleCellProps {
  text: string
}

/** Compact conditions cell; full text is available on hover/focus. */
export function ComisionDetalleCell({ text }: ComisionDetalleCellProps) {
  if (!text || text === '—') {
    return <span className="text-muted-foreground">—</span>
  }

  return (
    <Tooltip>
      <TooltipTrigger
        delay={200}
        closeOnClick={false}
        render={
          <span
            tabIndex={0}
            className="text-muted-foreground focus-visible:ring-ring/60 block max-w-[18rem] cursor-help truncate outline-none focus-visible:ring-1"
          />
        }
      >
        {text}
      </TooltipTrigger>
      <TooltipContent
        side="top"
        className="max-w-[22rem] px-2.5 py-1.5 text-left leading-snug"
      >
        {text}
      </TooltipContent>
    </Tooltip>
  )
}
