import { Fragment, useMemo, type ReactNode } from 'react'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { findGlossaryMatches, type GlossaryEntry } from '@/lib/glossary'
import { cn } from '@/lib/utils'

interface GlossaryTextProps {
  text: string
  className?: string
}

function GlossaryTerm({
  matched,
  entry,
}: {
  matched: string
  entry: GlossaryEntry
}) {
  const title = entry.label
    ? `${entry.label} (${entry.term})`
    : entry.term

  return (
    <Tooltip>
      <TooltipTrigger
        delay={200}
        closeOnClick={false}
        render={
          <span
            tabIndex={0}
            data-glossary-term=""
            aria-label={`Glosario: ${title}`}
            className={cn(
              'cursor-help underline decoration-dotted underline-offset-2',
              'rounded-[1px] outline-none',
              'focus-visible:ring-1 focus-visible:ring-ring/60',
            )}
          />
        }
      >
        {matched}
      </TooltipTrigger>
      <TooltipContent
        side="top"
        className="flex max-w-[16rem] flex-col items-start gap-0.5 px-2.5 py-1.5 text-left leading-snug"
      >
        <div className="font-medium">
          {entry.label ? (
            <>
              <span className="font-semibold">{entry.label}</span>
              <span className="text-background/70"> · {entry.term}</span>
            </>
          ) : (
            <span className="font-semibold">{entry.term}</span>
          )}
        </div>
        <p className="text-background/85 font-normal">{entry.description}</p>
      </TooltipContent>
    </Tooltip>
  )
}

/** Wraps recognized jargon in `text` with accessible glossary tooltips (first hit per term). */
export function GlossaryText({ text, className }: GlossaryTextProps) {
  const parts = useMemo(() => {
    const matches = findGlossaryMatches(text)
    if (matches.length === 0) {
      return null
    }
    const nodes: ReactNode[] = []
    let cursor = 0
    matches.forEach((m, i) => {
      if (m.start > cursor) {
        nodes.push(
          <Fragment key={`t-${i}-pre`}>{text.slice(cursor, m.start)}</Fragment>,
        )
      }
      nodes.push(
        <GlossaryTerm
          key={`t-${i}-${m.entry.term}`}
          matched={m.matched}
          entry={m.entry}
        />,
      )
      cursor = m.end
    })
    if (cursor < text.length) {
      nodes.push(<Fragment key="t-tail">{text.slice(cursor)}</Fragment>)
    }
    return nodes
  }, [text])

  if (!parts) {
    return className ? <span className={className}>{text}</span> : <>{text}</>
  }

  return <span className={className}>{parts}</span>
}
