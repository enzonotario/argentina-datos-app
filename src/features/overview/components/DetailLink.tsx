import { Link, type LinkProps } from '@tanstack/react-router'
import type { ReactNode } from 'react'

interface DetailLinkProps {
  to: LinkProps['to']
  children?: ReactNode
}

/** Compact panel header action linking to a section detail route. */
export function DetailLink({ to, children = 'Detalle' }: DetailLinkProps) {
  return (
    <Link
      to={to}
      className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
    >
      {children}
    </Link>
  )
}
