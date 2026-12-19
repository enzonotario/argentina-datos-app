import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function MapLegendNote({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <p className={cn('text-muted-foreground font-mono text-[10px]', className)}>
      {children}
    </p>
  )
}
