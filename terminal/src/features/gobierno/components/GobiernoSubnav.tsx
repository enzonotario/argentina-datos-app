import { Link, useRouterState } from '@tanstack/react-router'
import { GOBIERNO_NAV } from '@/features/gobierno/gobierno-nav'
import { cn } from '@/lib/utils'

export function GobiernoSubnav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  return (
    <nav className="flex flex-wrap items-center gap-1 border-b pb-2" aria-label="Gobierno">
      {GOBIERNO_NAV.map((link) => {
        const active =
          'exact' in link && link.exact
            ? pathname === link.to
            : pathname === link.to || pathname.startsWith(`${link.to}/`)
        return (
          <Link
            key={link.to}
            to={link.to}
            className={cn(
              'rounded border px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase',
              active
                ? 'border-foreground/30 bg-muted text-foreground'
                : 'border-transparent text-muted-foreground hover:border-border hover:bg-muted/50',
            )}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
