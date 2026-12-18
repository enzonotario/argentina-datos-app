import { useId, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { cn } from '@/lib/utils'

/** Muted, theme-aware accent. Same token in light and dark. */
export type DashboardSectionTone =
  'fx' | 'activity' | 'risk' | 'savings' | 'markets' | 'public' | 'social' | 'territory'

const TONE_BORDER: Record<DashboardSectionTone, string> = {
  fx: 'border-l-chart-1',
  activity: 'border-l-chart-3',
  risk: 'border-l-chart-4',
  savings: 'border-l-chart-2',
  markets: 'border-l-chart-5',
  public: 'border-l-primary',
  social: 'border-l-accent-foreground',
  territory: 'border-l-muted-foreground',
}

const TONE_ICON: Record<DashboardSectionTone, string> = {
  fx: 'text-chart-1',
  activity: 'text-chart-3',
  risk: 'text-chart-4',
  savings: 'text-chart-2',
  markets: 'text-chart-5',
  public: 'text-primary',
  social: 'text-accent-foreground',
  territory: 'text-muted-foreground',
}

const TONE_DOT: Record<DashboardSectionTone, string> = {
  fx: 'bg-chart-1',
  activity: 'bg-chart-3',
  risk: 'bg-chart-4',
  savings: 'bg-chart-2',
  markets: 'bg-chart-5',
  public: 'bg-primary',
  social: 'bg-accent-foreground',
  territory: 'bg-muted-foreground',
}

interface DashboardSectionProps {
  title: string
  description?: string
  icon: LucideIcon
  tone?: DashboardSectionTone
  children: ReactNode
  className?: string
}

/**
 * Thematic group of dashboard rows. Heading is a real `h2`; the icon is decorative.
 * Accent is a hairline, a tinted icon and a dot — no filled backgrounds.
 */
export function DashboardSection({
  title,
  description,
  icon: Icon,
  tone = 'fx',
  children,
  className,
}: DashboardSectionProps) {
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className={cn('min-w-0 border-l-2 pl-3', TONE_BORDER[tone], className)}
    >
      <header className="mb-2 flex items-start gap-2">
        <Icon aria-hidden className={cn('mt-0.5 size-3.5 shrink-0', TONE_ICON[tone])} />
        <div className="min-w-0">
          <h2
            id={headingId}
            className="flex items-center gap-1.5 text-xs font-semibold tracking-tight"
          >
            <span
              aria-hidden
              className={cn('size-1.5 shrink-0 rounded-full', TONE_DOT[tone])}
            />
            {title}
          </h2>
          {description ? (
            <p className="text-muted-foreground mt-0.5 text-[11px] leading-snug">
              <GlossaryText text={description} />
            </p>
          ) : null}
        </div>
      </header>
      {children}
    </section>
  )
}
