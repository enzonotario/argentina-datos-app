import { useMemo, useState } from 'react'
import {
  DashboardCell,
  DashboardGrid,
  DashboardGridItem,
  DashboardRow,
  MasonryZone,
} from '@/components/layout/DashboardGrid'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { Input } from '@/components/ui/input'
import { GobiernoSubnav } from '@/features/gobierno/components/GobiernoSubnav'
import { VoteDetailPanel } from '@/features/gobierno/components/VoteDetailPanel'
import { VotesTable } from '@/features/gobierno/components/VotesTable'
import { useVotacionesAnio } from '@/hooks/gobierno'
import type { ActaVotacion, Camara } from '@/types/gobierno'

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: 8 }, (_, i) => CURRENT_YEAR - i)

export function VotacionesPage() {
  const [year, setYear] = useState(CURRENT_YEAR)
  const [camara, setCamara] = useState<'ambas' | Camara>('ambas')
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<ActaVotacion | null>(null)

  const camaras: Camara[] =
    camara === 'ambas' ? ['diputados', 'senado'] : camara === 'diputados' ? ['diputados'] : ['senado']

  const votos = useVotacionesAnio(year, camaras)

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    const rows = votos.data ?? []
    if (!query) return rows
    return rows.filter(
      (a) =>
        a.titulo.toLowerCase().includes(query) ||
        a.resultado.toLowerCase().includes(query),
    )
  }, [votos.data, q])

  const sourceName =
    camara === 'senado'
      ? votos.sources.senado.name
      : camara === 'diputados'
        ? votos.sources.diputados.name
        : 'ArgentinaDatos'

  const sourceUrl =
    camara === 'senado' ? votos.sources.senado.url : votos.sources.diputados.url

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div className="space-y-1">
          <h1 className="text-sm font-semibold tracking-tight">Votaciones</h1>
          <p className="text-muted-foreground text-xs">
            Actas de ambas cámaras. Preferimos consultas por año (payloads grandes).
          </p>
        </div>
        <GobiernoSubnav />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="text-muted-foreground font-mono text-[10px] uppercase">Año</label>
        <select
          value={year}
          onChange={(e) => {
            setYear(Number(e.target.value))
            setSelected(null)
          }}
          className="border-input bg-background h-7 rounded-md border px-2 font-mono text-[11px]"
        >
          {YEARS.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select
          value={camara}
          onChange={(e) => {
            setCamara(e.target.value as 'ambas' | Camara)
            setSelected(null)
          }}
          className="border-input bg-background h-7 rounded-md border px-2 font-mono text-[11px]"
        >
          <option value="ambas">Ambas cámaras</option>
          <option value="diputados">Diputados</option>
          <option value="senado">Senado</option>
        </select>
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar título / resultado…"
          className="h-7 max-w-sm font-mono text-xs"
        />
        <span className="text-muted-foreground font-mono text-[10px]">
          {filtered.length} actas
        </span>
      </div>

      <DashboardGrid>
        {selected ? (
          <MasonryZone>
            <DashboardGridItem colSpan={7}>
              <DashboardPanel
                title={`Actas ${year}`}
                panelKey="actas"
                description={
                  camara === 'ambas'
                    ? 'Diputados + Senado'
                    : camara === 'diputados'
                      ? 'Cámara de Diputados'
                      : 'Senado'
                }
                loading={votos.isLoading}
                error={votos.isError ? votos.error : null}
                empty={!votos.isLoading && !votos.isError && filtered.length === 0}
                emptyMessage={`Sin votaciones para ${year}`}
                sourceName={sourceName}
                sourceUrl={sourceUrl}
                updatedAt={votos.updatedAt}
              >
                <VotesTable
                  data={filtered}
                  selectedId={selected?.id}
                  onSelect={setSelected}
                />
              </DashboardPanel>
            </DashboardGridItem>
            <DashboardGridItem colSpan={5}>
              <VoteDetailPanel
                acta={selected}
                sourceName={
                  selected.camara === 'diputados'
                    ? votos.sources.diputados.name
                    : votos.sources.senado.name
                }
                sourceUrl={
                  selected.camara === 'diputados'
                    ? votos.sources.diputados.url
                    : votos.sources.senado.url
                }
              />
            </DashboardGridItem>
          </MasonryZone>
        ) : (
          <DashboardRow>
            <DashboardCell span={12}>
              <DashboardPanel
                title={`Actas ${year}`}
                panelKey="actas"
                description={
                  camara === 'ambas'
                    ? 'Diputados + Senado'
                    : camara === 'diputados'
                      ? 'Cámara de Diputados'
                      : 'Senado'
                }
                loading={votos.isLoading}
                error={votos.isError ? votos.error : null}
                empty={!votos.isLoading && !votos.isError && filtered.length === 0}
                emptyMessage={`Sin votaciones para ${year}`}
                sourceName={sourceName}
                sourceUrl={sourceUrl}
                updatedAt={votos.updatedAt}
              >
                <VotesTable
                  data={filtered}
                  selectedId={undefined}
                  onSelect={setSelected}
                />
              </DashboardPanel>
            </DashboardCell>
          </DashboardRow>
        )}
      </DashboardGrid>
    </div>
  )
}
