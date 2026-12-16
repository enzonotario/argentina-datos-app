import { formatCompact, formatDate, formatNumber } from '@/lib/format'
import type { ProvinciaRankingRow } from '@/types/territorio'
import { provinciaSeriesApiUrl } from '@/services/territorio'

interface ProvinceDetailPanelProps {
  province: ProvinciaRankingRow | null
}

export function ProvinceDetailPanel({ province }: ProvinceDetailPanelProps) {
  if (!province) {
    return (
      <div className="text-muted-foreground flex min-h-[160px] items-center justify-center p-4 font-mono text-[11px]">
        Seleccioná una provincia en el mapa o la tabla
      </div>
    )
  }

  return (
    <div className="space-y-3 p-2">
      <div>
        <h3 className="text-sm font-semibold tracking-tight">{province.nombre}</h3>
        <p className="text-muted-foreground font-mono text-[10px]">ID Georef {province.id}</p>
      </div>
      <dl className="grid grid-cols-2 gap-2 font-mono text-xs">
        <div className="border-border rounded-sm border p-2">
          <dt className="text-muted-foreground text-[10px] tracking-wider uppercase">
            Población
          </dt>
          <dd className="tabular-nums">
            {province.poblacion != null
              ? formatNumber(province.poblacion, { maximumFractionDigits: 0 })
              : '—'}
          </dd>
        </div>
        <div className="border-border rounded-sm border p-2">
          <dt className="text-muted-foreground text-[10px] tracking-wider uppercase">
            Compacto
          </dt>
          <dd className="tabular-nums">
            {province.poblacion != null ? formatCompact(province.poblacion) : '—'}
          </dd>
        </div>
        <div className="border-border rounded-sm border p-2">
          <dt className="text-muted-foreground text-[10px] tracking-wider uppercase">
            Share
          </dt>
          <dd className="tabular-nums">
            {province.share != null ? `${formatNumber(province.share * 100)}%` : '—'}
          </dd>
        </div>
        <div className="border-border rounded-sm border p-2">
          <dt className="text-muted-foreground text-[10px] tracking-wider uppercase">
            Fecha dato
          </dt>
          <dd className="tabular-nums">
            {province.poblacionFecha ? formatDate(province.poblacionFecha) : '—'}
          </dd>
        </div>
        <div className="border-border col-span-2 rounded-sm border p-2">
          <dt className="text-muted-foreground text-[10px] tracking-wider uppercase">
            Centroide
          </dt>
          <dd className="tabular-nums">
            {formatNumber(province.centroide.lat, { maximumFractionDigits: 4 })},{' '}
            {formatNumber(province.centroide.lon, { maximumFractionDigits: 4 })}
          </dd>
        </div>
      </dl>
      {province.seriesId ? (
        <a
          href={provinciaSeriesApiUrl(province.seriesId)}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
        >
          Serie · {province.seriesId}
        </a>
      ) : null}
    </div>
  )
}
