import { Link, useRouterState } from '@tanstack/react-router'
import { APP_NAV_ITEMS } from '@/components/layout/app-nav'
import { cn } from '@/lib/utils'

export function AppNavigation() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  return (
    <nav className="flex items-center gap-0.5 overflow-x-auto" aria-label="Principal">
      {APP_NAV_ITEMS.map((item) => {
        const active =
          item.to === '/'
            ? pathname === '/'
            : pathname === item.to || pathname.startsWith(`${item.to}/`)

        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              'rounded px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors',
              active
                ? 'bg-muted text-foreground'
                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
            )}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
