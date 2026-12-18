import { Link, useRouterState } from '@tanstack/react-router'
import { TERRITORIO_NAV } from '@/features/territorio/territorio-nav'
import { cn } from '@/lib/utils'

export function TerritorioSubNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  return (
    <nav
      className="flex flex-wrap items-center gap-1 border-b pb-2"
      aria-label="Territorio"
    >
      {TERRITORIO_NAV.map((link) => {
        const active =
          'exact' in link && link.exact
            ? pathname === link.to
            : pathname === link.to || pathname.startsWith(`${link.to}/`)
        return (
          <Link
            key={link.to}
            to={link.to}
            className={cn(
              'rounded px-2 py-1 font-mono text-[10px] tracking-wider uppercase transition-colors',
              active
                ? 'bg-muted text-foreground'
                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
            )}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
