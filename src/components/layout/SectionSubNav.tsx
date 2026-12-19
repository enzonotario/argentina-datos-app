import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useRouterState } from '@tanstack/react-router'
import { isNavLinkActive, type SiteNavLink } from '@/components/layout/site-pages'
import { cn } from '@/lib/utils'

interface SectionSubNavProps {
  links: readonly SiteNavLink[]
  ariaLabel: string
  variant?: 'plain' | 'bordered'
}

function updateFades(node: HTMLElement): { left: boolean; right: boolean } {
  const max = node.scrollWidth - node.clientWidth
  return {
    left: node.scrollLeft > 2,
    right: max - node.scrollLeft > 2,
  }
}

export function SectionSubNav({
  links,
  ariaLabel,
  variant = 'plain',
}: SectionSubNavProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const scrollerRef = useRef<HTMLElement>(null)
  const [fades, setFades] = useState({ left: false, right: false })

  useLayoutEffect(() => {
    const node = scrollerRef.current
    if (!node) return

    const sync = () => setFades(updateFades(node))
    sync()

    const active = node.querySelector<HTMLElement>('[aria-current="page"]')
    active?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'auto' })
    sync()

    node.addEventListener('scroll', sync, { passive: true })
    const observer = new ResizeObserver(sync)
    observer.observe(node)
    return () => {
      node.removeEventListener('scroll', sync)
      observer.disconnect()
    }
  }, [pathname, links])

  return (
    <div className="relative min-w-0">
      <div
        aria-hidden
        className={cn(
          'from-background pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-linear-to-r to-transparent md:hidden',
          fades.left ? 'opacity-100' : 'opacity-0',
        )}
      />
      <div
        aria-hidden
        className={cn(
          'from-background pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-linear-to-l to-transparent md:hidden',
          fades.right ? 'opacity-100' : 'opacity-0',
        )}
      />
      <nav
        ref={scrollerRef}
        className={cn(
          'flex items-center gap-1 border-b pb-2',
          'max-md:[scrollbar-width:none] max-md:flex-nowrap max-md:overflow-x-auto max-md:overscroll-x-contain max-md:[&::-webkit-scrollbar]:hidden',
          'md:flex-wrap',
        )}
        aria-label={ariaLabel}
      >
        {links.map((link) => {
          const active = isNavLinkActive(pathname, link)
          return (
            <Link
              key={link.to}
              to={link.to}
              activeOptions={{ exact: Boolean(link.exact) || link.to === '/' }}
              className={cn(
                'shrink-0 font-mono text-[10px] tracking-wider whitespace-nowrap uppercase',
                variant === 'bordered'
                  ? 'rounded border px-2 py-0.5'
                  : 'rounded px-2 py-1 transition-colors',
                variant === 'bordered'
                  ? active
                    ? 'border-foreground/30 bg-muted text-foreground'
                    : 'text-muted-foreground hover:border-border hover:bg-muted/50 border-transparent'
                  : active
                    ? 'bg-muted text-foreground'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
              )}
            >
              {link.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
