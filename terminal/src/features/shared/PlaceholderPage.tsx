import { Link } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'

interface PlaceholderPageProps {
  title: string
  description?: string
  links?: { to: string; label: string }[]
}

export function PlaceholderPage({ title, description, links }: PlaceholderPageProps) {
  return (
    <div className="space-y-3 py-6">
      <div className="flex items-center gap-2">
        <h1 className="font-mono text-sm font-medium tracking-wider uppercase">{title}</h1>
        <Badge variant="outline" className="font-mono text-[10px]">
          PLACEHOLDER
        </Badge>
      </div>
      <p className="text-muted-foreground max-w-xl text-sm">
        {description ??
          'Sección pendiente. Se conectará a datos reales en fases posteriores.'}
      </p>
      {links && links.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {links.map((link) => (
            <li key={link.to}>
              <Link
                to={link.to}
                className="border-border hover:bg-muted rounded border px-2 py-1 font-mono text-[11px]"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
