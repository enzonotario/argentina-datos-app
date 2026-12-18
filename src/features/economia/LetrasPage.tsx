import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { YieldCurveChart, type YieldMetric } from '@/components/charts/YieldCurveChart'
import {
  DashboardCell,
  DashboardGrid,
  DashboardRow,
  KPI_ROW_HEIGHT,
} from '@/components/layout/DashboardGrid'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { ChangeCell, DashboardTable } from '@/components/tables/DashboardTable'
import { GlossaryText } from '@/components/dashboard/GlossaryText'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { DownloadCsvButton } from '@/features/economia/components/DownloadCsvButton'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { KpiSlot } from '@/features/economia/components/KpiSlot'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { useLetras } from '@/hooks/economia'
import { formatDate, formatNumber } from '@/lib/format'
import {
  bestLetraByTem,
  ECONOMIA_ENDPOINTS,
  ECONOMIA_SOURCES,
  letraLongest,
  letraMedianTem,
  letraShortest,
} from '@/services/economia'
import type { LetraRow } from '@/types/economia'

const YIELD_TABS: { id: YieldMetric; label: string }[] = [
  { id: 'tem', label: 'TEM %' },
  { id: 'tna', label: 'TNA %' },
]

export function LetrasPage() {
  const query = useLetras()
  const [metric, setMetric] = useState<YieldMetric>('tem')

  const rows = useMemo(() => query.data?.letras ?? [], [query.data])
  const best = useMemo(() => bestLetraByTem(rows), [rows])
  const medianTem = useMemo(() => letraMedianTem(rows), [rows])
  const shortest = useMemo(() => letraShortest(rows), [rows])
  const longest = useMemo(() => letraLongest(rows), [rows])

  const columns = useMemo<ColumnDef<LetraRow>[]>(
    () => [
      { accessorKey: 'ticker', header: 'Ticker' },
      { accessorKey: 'tipo', header: 'Tipo' },
      {
        accessorKey: 'fechaVencimiento',
        header: 'Vencimiento',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
      {
        accessorKey: 'diasAlVencimiento',
        header: 'Días',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 0 }),
      },
      {
        accessorKey: 'precioArs',
        header: 'Precio',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) =>
          formatNumber(getValue<number>(), { maximumFractionDigits: 2 }),
      },
      {
        accessorKey: 'variacionPorcentaje',
        header: 'Var %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => (
          <ChangeCell value={getValue<number>()} asPercent asRatio={false} />
        ),
      },
      {
        accessorKey: 'tnaPorcentaje',
        header: 'TNA',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'teaPorcentaje',
        header: 'TEA',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'temPorcentaje',
        header: 'TEM',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatNumber(getValue<number>()),
      },
      {
        accessorKey: 'duracionAnios',
        header: 'Duración',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const v = getValue<number | null | undefined>()
          return v == null ? '—' : `${formatNumber(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} años`
        },
      },
    ],
    [],
  )

  const csvRows = rows.map((r) => ({
    ticker: r.ticker,
    tipo: r.tipo,
    fechaVencimiento: r.fechaVencimiento,
    diasAlVencimiento: r.diasAlVencimiento,
    precioArs: r.precioArs,
    variacionPorcentaje: r.variacionPorcentaje,
    tnaPorcentaje: r.tnaPorcentaje,
    teaPorcentaje: r.teaPorcentaje,
    temPorcentaje: r.temPorcentaje,
    tna360Porcentaje: r.tna360Porcentaje,
    duracionAnios: r.duracionAnios,
  }))

  const loading = query.isLoading
  const error = query.isError
  const empty = !loading && !error && rows.length === 0
  const sources = [
    {
      name: ECONOMIA_SOURCES.letras.agency,
      url: ECONOMIA_SOURCES.letras.url,
    },
  ]

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            <GlossaryText text="LECAPs y BONCAPs" />
          </h1>
          <p className="text-muted-foreground text-xs">
            <GlossaryText text="Letras del Tesoro capitalizables · BONCAP si el ticker empieza con T · curva por días al vencimiento." />
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <DownloadCsvButton
          filename="letras-lecap-boncap.csv"
          rows={csvRows}
          disabled={rows.length === 0}
        />
        <a
          href={ECONOMIA_ENDPOINTS.letras}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
        >
          API raw
        </a>
      </div>

      <DashboardGrid>
        <DashboardRow height={KPI_ROW_HEIGHT}>
          <DashboardCell span={2}>
            <KpiSlot
              label="Mejor TEM"
              loading={loading}
              error={error}
              value={best?.temPorcentaje}
              unit="%"
              footer={best ? `${best.ticker} · ${best.tipo}` : '—'}
              footerTitle={best?.ticker}
              sources={sources}
            />
          </DashboardCell>
          <DashboardCell span={2}>
            <KpiSlot
              label="TEM mediana"
              loading={loading}
              error={error}
              value={medianTem ?? undefined}
              unit="%"
              footer={`${rows.length} letras`}
              sources={sources}
            />
          </DashboardCell>
          <DashboardCell span={2}>
            <KpiSlot
              label="Cantidad"
              loading={loading}
              error={error}
              value={rows.length || undefined}
              format="number"
              unit="letras"
              footer={`${rows.filter((r) => r.tipo === 'LECAP').length} LECAP · ${rows.filter((r) => r.tipo === 'BONCAP').length} BONCAP`}
              sources={sources}
            />
          </DashboardCell>
          <DashboardCell span={3}>
            <KpiSlot
              label="Más corta"
              loading={loading}
              error={error}
              value={shortest?.diasAlVencimiento}
              format="number"
              unit="días"
              footer={
                shortest
                  ? `${shortest.ticker} · ${formatDate(shortest.fechaVencimiento)}`
                  : '—'
              }
              footerTitle={shortest?.ticker}
              sources={sources}
            />
          </DashboardCell>
          <DashboardCell span={3}>
            <KpiSlot
              label="Más larga"
              loading={loading}
              error={error}
              value={longest?.diasAlVencimiento}
              format="number"
              unit="días"
              footer={
                longest
                  ? `${longest.ticker} · ${formatDate(longest.fechaVencimiento)}`
                  : '—'
              }
              footerTitle={longest?.ticker}
              sources={sources}
            />
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <DashboardPanel
              title="Curva de rendimientos"
              description="Días al vencimiento vs TEM/TNA · LECAP vs BONCAP"
              loading={loading}
              error={error ? 'No se pudo cargar letras' : null}
              empty={empty}
              sourceName={ECONOMIA_SOURCES.letras.agency}
              sourceUrl={ECONOMIA_SOURCES.letras.url}
              updatedAt={query.data?.fechaActualizacion}
              updatedAtPattern="dd/MM HH:mm"
              actions={
                <SegmentedTabs
                  tabs={YIELD_TABS}
                  value={metric}
                  onChange={(id) => setMetric(id as YieldMetric)}
                  aria-label="Métrica de rendimiento"
                />
              }
            >
              <YieldCurveChart letras={rows} metric={metric} height={300} />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>

        <DashboardRow>
          <DashboardCell span={12}>
            <DashboardPanel
              title="Tabla de letras"
              description="Ordenable · precio y tasas"
              loading={loading}
              error={error ? 'No se pudo cargar letras' : null}
              empty={empty}
              sourceName={ECONOMIA_SOURCES.letras.agency}
              sourceUrl={ECONOMIA_SOURCES.letras.url}
              updatedAt={query.data?.fechaActualizacion}
              updatedAtPattern="dd/MM HH:mm"
            >
              <DashboardTable
                data={rows}
                columns={columns}
                initialSorting={[{ id: 'diasAlVencimiento', desc: false }]}
              />
            </DashboardPanel>
          </DashboardCell>
        </DashboardRow>
      </DashboardGrid>

      <SourceMetaBlock
        meta={{
          ...ECONOMIA_SOURCES.letras,
          lastDataDate: query.data?.fechaActualizacion ?? null,
        }}
      />
    </div>
  )
}
