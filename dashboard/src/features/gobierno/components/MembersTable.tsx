import { useMemo, useState } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export interface MemberRow {
  id: string
  nombre: string
  bloque: string
  provincia: string
}

interface MembersTableProps {
  data: MemberRow[]
  className?: string
  nombreHeader?: string
}

export function MembersTable({
  data,
  className,
  nombreHeader = 'Nombre',
}: MembersTableProps) {
  const [q, setQ] = useState('')
  const [bloque, setBloque] = useState('all')
  const [provincia, setProvincia] = useState('all')

  const bloques = useMemo(
    () =>
      Array.from(new Set(data.map((d) => d.bloque)))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [data],
  )
  const provincias = useMemo(
    () =>
      Array.from(new Set(data.map((d) => d.provincia)))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [data],
  )

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return data.filter((row) => {
      if (bloque !== 'all' && row.bloque !== bloque) return false
      if (provincia !== 'all' && row.provincia !== provincia) return false
      if (!query) return true
      return (
        row.nombre.toLowerCase().includes(query) ||
        row.bloque.toLowerCase().includes(query) ||
        row.provincia.toLowerCase().includes(query)
      )
    })
  }, [data, q, bloque, provincia])

  const columns = useMemo<ColumnDef<MemberRow>[]>(
    () => [
      { accessorKey: 'nombre', header: nombreHeader },
      { accessorKey: 'bloque', header: 'Bloque' },
      { accessorKey: 'provincia', header: 'Provincia' },
    ],
    [nombreHeader],
  )

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar…"
          className="h-7 max-w-xs font-mono text-xs"
        />
        <select
          value={bloque}
          onChange={(e) => setBloque(e.target.value)}
          className="border-input bg-background h-7 rounded-md border px-2 font-mono text-[11px]"
        >
          <option value="all">Todos los bloques</option>
          {bloques.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <select
          value={provincia}
          onChange={(e) => setProvincia(e.target.value)}
          className="border-input bg-background h-7 rounded-md border px-2 font-mono text-[11px]"
        >
          <option value="all">Todas las provincias</option>
          {provincias.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <span className="text-muted-foreground font-mono text-[10px]">
          {filtered.length}/{data.length}
        </span>
      </div>
      <DashboardTable
        data={filtered}
        columns={columns}
        initialSorting={[{ id: 'nombre', desc: false }]}
      />
    </div>
  )
}
