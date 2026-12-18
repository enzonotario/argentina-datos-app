import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface DashboardPanelActionsProps {
  children: ReactNode
  className?: string
}

export function DashboardPanelActions({ children, className }: DashboardPanelActionsProps) {
  return <div className={cn('flex items-center gap-0.5', className)}>{children}</div>
}
