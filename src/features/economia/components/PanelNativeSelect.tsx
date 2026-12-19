import { CAPTURE_EXCLUDE_ATTR } from '@/lib/panel-capture'

interface PanelNativeSelectProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  options: { id: string; label: string }[]
}

/** Compact `<select>` used in panel toolbars (excluded from PNG capture). */
export function PanelNativeSelect({
  id,
  label,
  value,
  onChange,
  options,
}: PanelNativeSelectProps) {
  return (
    <label
      className="text-muted-foreground flex items-center gap-1.5 font-mono text-[10px] uppercase"
      htmlFor={id}
      {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
    >
      {label}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="border-border bg-background text-foreground h-6 max-w-[16rem] rounded-sm border px-1.5 font-mono text-[11px]"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
