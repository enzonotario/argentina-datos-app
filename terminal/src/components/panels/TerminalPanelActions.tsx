import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface TerminalPanelActionsProps {
  children: ReactNode
  className?: string
}

export function TerminalPanelActions({ children, className }: TerminalPanelActionsProps) {
  return <div className={cn('flex items-center gap-0.5', className)}>{children}</div>
}
