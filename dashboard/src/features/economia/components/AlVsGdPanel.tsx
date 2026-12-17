import { useMemo, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { DumbbellChart, type DumbbellItem } from '@/components/charts/DumbbellChart'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { useArgBonds } from '@/hooks/economia'
import { formatNumber } from '@/lib/format'
import { bonosUsdPairs, ECONOMIA_SOURCES } from '@/services/economia'

interface AlVsGdPanelProps {
  /** Replaces the default link to Bonos USD. Pass `null` on that page. */
  actions?: ReactNode
}

function formatSpread(value: number): string {
  const text = formatNumber(Math.abs(value), {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  })
  if (value > 0) return `+${text}%`
  if (value < 0) return `−${text}%`
  return `${text}%`
}

/** Bonar (local law) vs Global (NY law) prices by maturity, in USD MEP. */
export function AlVsGdPanel({ actions }: AlVsGdPanelProps) {
  const bonds = useArgBonds()
  const items = useMemo<DumbbellItem[]>(() => {
    return bonosUsdPairs(bonds.data ?? [])
      .filter((pair) => pair.alPrice != null || pair.gdPrice != null)
      .map((pair) => ({
        label: String(pair.maturityYear),
        left: pair.alPrice,
        right: pair.gdPrice,
        note: pair.spreadPct == null ? null : formatSpread(pair.spreadPct),
        detail: `${pair.alTicker} / ${pair.gdTicker} · USD MEP`,
      }))
  }, [bonds.data])

  return (
    <DashboardPanel
      title="AL vs GD por vencimiento"
      description="Precio en USD MEP, no TIR. El texto es el spread (GD/AL − 1)."
      loading={bonds.isLoading}
      error={bonds.isError ? 'No se pudo cargar bonos Data912' : null}
      empty={!bonds.isLoading && !bonds.isError && items.length === 0}
      sourceName={ECONOMIA_SOURCES.bonosUsd.agency}
      sourceUrl={ECONOMIA_SOURCES.bonosUsd.url}
      actions={
        actions !== undefined ? (
          actions
        ) : (
          <Link
            to="/economia/bonos-usd"
            className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase"
          >
            Detalle
          </Link>
        )
      }
    >
      <DumbbellChart
        items={items}
        leftName="Bonar · ley local"
        rightName="Global · ley NY"
      />
    </DashboardPanel>
  )
}
