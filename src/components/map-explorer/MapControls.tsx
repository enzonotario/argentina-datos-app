import type { ReactNode, SelectHTMLAttributes } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export const mapSelectClassName =
  'border-border bg-background text-foreground h-7 w-full max-w-full min-w-0 rounded-sm border px-1.5 font-mono text-[11px]'

export function MapControls({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex w-full min-w-0 flex-col gap-3 md:flex-row md:flex-wrap md:items-end lg:flex-col lg:items-stretch',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function MapControlField({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode
  hint?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex w-full min-w-0 max-w-full flex-col gap-1 md:min-w-[9.5rem] md:flex-1 lg:w-full lg:min-w-0 lg:flex-none',
        className,
      )}
    >
      <label className="text-muted-foreground flex min-w-0 max-w-full flex-col gap-1 font-mono text-[10px] uppercase">
        {label}
        {children}
      </label>
      {hint ? (
        <div className="text-muted-foreground font-mono text-[10px] normal-case">
          {hint}
        </div>
      ) : null}
    </div>
  )
}

export function MapSelect({
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(mapSelectClassName, className)} {...props} />
}

export function MapYearSlider({
  label = 'Año',
  value,
  min,
  max,
  disabled,
  onChange,
  hint,
}: {
  label?: string
  value: number | null
  min: number
  max: number
  disabled?: boolean
  onChange: (year: number) => void
  hint?: ReactNode
}) {
  return (
    <MapControlField label={`${label} ${value ?? '—'}`} hint={hint}>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value ?? max}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="accent-foreground h-7 w-full"
      />
    </MapControlField>
  )
}

export function MapSegmentedToggle<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label?: ReactNode
  value: T
  options: { id: T; label: string; disabled?: boolean }[]
  onChange: (id: T) => void
  className?: string
}) {
  return (
    <MapControlField label={label ?? '\u00a0'} className={className}>
      <div className="flex flex-wrap gap-1">
        {options.map((option) => (
          <Button
            key={option.id}
            type="button"
            size="xs"
            variant={value === option.id ? 'default' : 'outline'}
            disabled={option.disabled}
            className="font-mono text-[10px] uppercase"
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </MapControlField>
  )
}
