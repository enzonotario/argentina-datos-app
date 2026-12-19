import { z } from 'zod'
import { apiGet, seriesGet, type SeriesPoint } from '@/services/api'
import type {
  ActaVotacion,
  BloqueCount,
  Diputado,
  ConfianzaGobiernoPunto,
  EventoPresidencial,
  Presidente,
  ResultadoFiscal,
  SenadoBloque,
  Senador,
  SerieFiscal,
  SerieFiscalMeta,
} from '@/types/gobierno'

const PeriodoSchema = z
  .object({
    inicio: z.string(),
    // `periodoReal.fin` is null while the senator is still in office.
    fin: z.string().nullable(),
  })
  .passthrough()

const DiputadoSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
    apellido: z.string(),
    bloque: z.string().nullable().optional(),
    provincia: z.string().nullable().optional(),
    foto: z.string().nullable().optional(),
    banca: z.number().nullable().optional(),
    ceseFecha: z.string().nullable().optional(),
    periodoMandato: PeriodoSchema.nullable().optional(),
    periodoBloque: PeriodoSchema.nullable().optional(),
  })
  .passthrough()

const SenadorSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
    bloque: z.string().nullable().optional(),
    provincia: z.string().nullable().optional(),
    partido: z.string().nullable().optional(),
    foto: z.string().nullable().optional(),
    periodoLegal: PeriodoSchema.nullable().optional(),
    periodoReal: PeriodoSchema.nullable().optional(),
  })
  .passthrough()

const SenadoBloqueSchema = z
  .object({
    id: z.string(),
    nombre: z.string(),
    presidente: z.string(),
    integrantes: z.number(),
    senadores: z.array(
      z.object({
        id: z.string(),
        nombre: z.string(),
      }),
    ),
    fuente: z.string().optional(),
  })
  .passthrough()

const DiputadoVotoSchema = z
  .object({
    diputado: z.string(),
    tipoVoto: z.string(),
    imagen: z.string().nullable().optional(),
  })
  .passthrough()

const DiputadosActaSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String),
    titulo: z.string().optional().default(''),
    resultado: z.string(),
    fecha: z.string(),
    votosAfirmativos: z.number(),
    votosNegativos: z.number(),
    abstenciones: z.number(),
    ausentes: z.number().optional().default(0),
    votos: z.array(DiputadoVotoSchema).optional().default([]),
  })
  .passthrough()

const SenadoVotoSchema = z
  .object({
    nombre: z.string(),
    voto: z.string(),
    banca: z.string().nullable().optional(),
  })
  .passthrough()

const SenadoActaSchema = z
  .object({
    actaId: z.union([z.string(), z.number()]),
    titulo: z.string().optional().default(''),
    proyecto: z.string().optional().default(''),
    descripcion: z.string().optional().default(''),
    resultado: z.string(),
    fecha: z.string(),
    afirmativos: z.number(),
    negativos: z.number(),
    abstenciones: z.number(),
    ausentes: z.number().optional().default(0),
    votos: z.array(SenadoVotoSchema).optional().default([]),
  })
  .passthrough()

/** True when the string is mostly expediente codes (O.D. / S- / CD-) without a topic. */
function isMostlyExpedienteCode(value: string): boolean {
  const v = value.trim()
  if (!v) return true
  // Descriptive text after a dash: "O.D. 4 - RÉGIMEN PENAL…"
  if (/\s[-–—]\s*\S{6,}/.test(v)) return false
  // Long title without expediente prefix
  if (!/^(O\.?D\.?|S-|CD-|PE-|OD\b)/i.test(v) && /[A-Za-zÁÉÍÓÚÜáéíóúü]{6,}/.test(v)) {
    return false
  }
  return /^(O\.?D\.?|S-|CD-|PE-|OD\b)/i.test(v)
}

/**
 * Prefer human-readable topic. Senado often puts the topic in `proyecto`
 * while `titulo` is only "O.D. 430/2026" / "S-611/26-PL".
 */
function resolveActaTitulo(
  titulo?: string | null,
  proyecto?: string | null,
  descripcion?: string | null,
  fallbackTitulo?: string | null,
): string {
  const t = titulo?.trim() ?? ''
  const p = proyecto?.trim() ?? ''
  const d = descripcion?.trim() ?? ''
  const inherited = fallbackTitulo?.trim() ?? ''

  if (p && (!t || isMostlyExpedienteCode(t))) return p
  if (t && !isMostlyExpedienteCode(t)) return t
  if (inherited) return inherited
  if (t) return t
  if (d && !isMostlyExpedienteCode(d)) return d
  if (d) return d
  return 'Sin título'
}

function proyectoKey(proyecto?: string | null): string | null {
  if (!proyecto) return null
  const m = proyecto.trim().match(/^(OD\s*[\d./]+)/i)
  return m?.[1]?.replace(/\s+/g, ' ').toUpperCase() ?? null
}

const PresidenteSchema = z
  .object({
    nombre: z.string(),
    inicio: z.string(),
    fin: z.string().nullable(),
    partido: z.string().nullable().optional(),
    vicepresidente: z.string().nullable().optional(),
    imagen: z.string().nullable().optional(),
    periodoPresidencial: z.string().nullable().optional(),
    partidoImagen: z.string().nullable().optional(),
  })
  .passthrough()

const ConfianzaGobiernoSchema = z
  .object({
    fecha: z.string(),
    valor: z.number(),
    variacion: z.number().nullable().optional(),
  })
  .passthrough()

const EventoPresidencialSchema = z
  .object({
    fecha: z.string(),
    tipo: z.string(),
    evento: z.string(),
  })
  .passthrough()

/** IMIG monthly — Sector Público Nacional No Financiero (base caja / esquema AIF). */
export const FISCAL_SERIES = {
  primario: '452.3_RESULTADO_RIO_0_M_18_54',
  financiero: '452.3_RESULTADO_ERO_0_M_20_25',
  intereses: '452.3_INTERESES_TOS_0_M_15_62',
} as const

export const FISCAL_LABEL =
  'Sector Público Nacional No Financiero (IMIG) — millones de pesos'

export const GOBIERNO_SOURCES = {
  diputados: {
    name: 'ArgentinaDatos',
    url: 'https://api.argentinadatos.com/v1/diputados/diputados',
  },
  senado: {
    name: 'ArgentinaDatos',
    url: 'https://api.argentinadatos.com/v1/senado/bloques',
  },
  votacionesDiputados: {
    name: 'ArgentinaDatos',
    url: 'https://api.argentinadatos.com/v1/diputados/actas',
  },
  votacionesSenado: {
    name: 'ArgentinaDatos',
    url: 'https://api.argentinadatos.com/v1/senado/actas',
  },
  presidentes: {
    name: 'ArgentinaDatos',
    url: 'https://api.argentinadatos.com/v1/presidentes',
  },
  eventosPresidenciales: {
    name: 'ArgentinaDatos',
    url: 'https://api.argentinadatos.com/v1/eventos/presidenciales',
  },
  confianzaGobierno: {
    name: 'ArgentinaDatos',
    url: 'https://api.argentinadatos.com/v1/politica/indices/confianza-gobierno',
  },
  confianzaGobiernoUltimo: {
    name: 'ArgentinaDatos',
    url: 'https://api.argentinadatos.com/v1/politica/indices/confianza-gobierno/ultimo',
  },
  fiscal: {
    name: 'datos.gob.ar',
    url: 'https://apis.datos.gob.ar/series/api/series/',
  },
} as const

function parseArray<T>(schema: z.ZodType<T>, data: unknown, label: string): T[] {
  const parsed = z.array(schema).safeParse(data)
  if (!parsed.success) {
    throw new Error(`Invalid ${label} response: ${parsed.error.message}`)
  }
  return parsed.data
}

function isOnOrBefore(dateIso: string, asOf: Date): boolean {
  return new Date(dateIso).getTime() <= asOf.getTime()
}

function isOnOrAfter(dateIso: string, asOf: Date): boolean {
  return new Date(dateIso).getTime() >= asOf.getTime()
}

/** Active deputies: mandate started and not yet ceased (257 seats). */
export function filterActiveDiputados(
  diputados: Diputado[],
  asOf: Date = new Date(),
): Diputado[] {
  const active = diputados.filter((d) => {
    const inicio = d.periodoMandato?.inicio
    const fin = d.ceseFecha ?? d.periodoMandato?.fin
    if (!inicio || !fin) return false
    return isOnOrBefore(inicio, asOf) && isOnOrAfter(fin, asOf)
  })

  const byId = new Map<string, Diputado>()
  for (const d of active) {
    const prev = byId.get(d.id)
    if (!prev) {
      byId.set(d.id, d)
      continue
    }
    const prevInicio = prev.periodoMandato?.inicio ?? ''
    const nextInicio = d.periodoMandato?.inicio ?? ''
    if (nextInicio > prevInicio) byId.set(d.id, d)
  }
  return Array.from(byId.values())
}

/** Active senators by legal period. */
export function filterActiveSenadores(
  senadores: Senador[],
  asOf: Date = new Date(),
): Senador[] {
  return senadores.filter((s) => {
    const inicio = s.periodoLegal?.inicio ?? s.periodoReal?.inicio
    const fin = s.periodoLegal?.fin ?? s.periodoReal?.fin
    if (!inicio || !fin) return false
    return isOnOrBefore(inicio, asOf) && isOnOrAfter(fin, asOf)
  })
}

export function composeBloquesFromMembers(
  members: Array<{ bloque?: string | null }>,
): BloqueCount[] {
  const counts = new Map<string, number>()
  for (const m of members) {
    const nombre = (m.bloque?.trim() || 'Sin bloque').replace(/\s+/g, ' ')
    counts.set(nombre, (counts.get(nombre) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([nombre, cantidad]) => ({ nombre, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre))
}

export function composeBloquesFromSenado(bloques: SenadoBloque[]): BloqueCount[] {
  return [...bloques]
    .map((b) => ({
      nombre: b.nombre,
      cantidad: b.integrantes || b.senadores?.length || 0,
    }))
    .sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre))
}

function normalizeSenadoVoto(voto: string): string {
  const v = voto.trim().toLowerCase()
  if (v === 'si' || v === 'sí' || v === 'afirmativo') return 'afirmativo'
  if (v === 'no' || v === 'negativo') return 'negativo'
  if (v === 'abstencion' || v === 'abstención' || v === 'abs') return 'abstencion'
  if (v === 'ausente') return 'ausente'
  return v
}

function sortActasDesc(actas: ActaVotacion[]): ActaVotacion[] {
  return [...actas].sort((a, b) => b.fecha.localeCompare(a.fecha))
}

export async function fetchDiputados(): Promise<Diputado[]> {
  const raw = await apiGet<unknown>('/diputados/diputados')
  return parseArray(DiputadoSchema, raw, 'diputados')
}

export async function fetchSenadores(): Promise<Senador[]> {
  const raw = await apiGet<unknown>('/senado/senadores')
  return parseArray(SenadorSchema, raw, 'senadores')
}

export async function fetchSenadoBloques(): Promise<SenadoBloque[]> {
  const raw = await apiGet<unknown>('/senado/bloques')
  return parseArray(SenadoBloqueSchema, raw, 'senado/bloques')
}

export async function fetchDiputadosActas(year: number): Promise<ActaVotacion[]> {
  const raw = await apiGet<unknown>(`/diputados/actas/${year}`)
  const actas = parseArray(DiputadosActaSchema, raw, `diputados/actas/${year}`)
  return sortActasDesc(
    actas.map((a) => ({
      id: `dip-${a.id}`,
      camara: 'diputados' as const,
      titulo: resolveActaTitulo(a.titulo),
      resultado: a.resultado,
      fecha: a.fecha,
      afirmativos: a.votosAfirmativos,
      negativos: a.votosNegativos,
      abstenciones: a.abstenciones,
      ausentes: a.ausentes,
      votos: a.votos.map((v) => ({
        nombre: v.diputado,
        voto: normalizeSenadoVoto(v.tipoVoto),
      })),
    })),
  )
}

export async function fetchSenadoActas(year: number): Promise<ActaVotacion[]> {
  const raw = await apiGet<unknown>(`/senado/actas/${year}`)
  const actas = parseArray(SenadoActaSchema, raw, `senado/actas/${year}`)
  // Chronological pass so later partial votes inherit the OD's descriptive titulo.
  const chronological = [...actas].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const lastTituloByOd = new Map<string, string>()
  const mapped = chronological.map((a) => {
    const od = proyectoKey(a.proyecto)
    const inherited = od ? lastTituloByOd.get(od) : undefined
    const titulo = resolveActaTitulo(a.titulo, a.proyecto, a.descripcion, inherited)
    if (od && a.titulo?.trim()) lastTituloByOd.set(od, a.titulo.trim())

    return {
      id: `sen-${a.actaId}`,
      camara: 'senado' as const,
      titulo,
      resultado: a.resultado,
      fecha: a.fecha,
      afirmativos: a.afirmativos,
      negativos: a.negativos,
      abstenciones: a.abstenciones,
      ausentes: a.ausentes,
      votos: a.votos.map((v) => ({
        nombre: v.nombre,
        voto: normalizeSenadoVoto(v.voto),
      })),
    }
  })
  return sortActasDesc(mapped)
}

export async function fetchPresidentes(): Promise<Presidente[]> {
  const raw = await apiGet<unknown>('/presidentes')
  return parseArray(PresidenteSchema, raw, 'presidentes').map((p) => ({
    ...p,
    partido: p.partido ?? '',
    vicepresidente: p.vicepresidente ?? '',
    imagen: p.imagen ?? undefined,
    periodoPresidencial: p.periodoPresidencial ?? undefined,
    partidoImagen: p.partidoImagen ?? undefined,
  }))
}

export async function fetchEventosPresidenciales(): Promise<EventoPresidencial[]> {
  const raw = await apiGet<unknown>('/eventos/presidenciales')
  return parseArray(EventoPresidencialSchema, raw, 'eventos/presidenciales')
}

export async function fetchConfianzaGobierno(): Promise<ConfianzaGobiernoPunto[]> {
  const raw = await apiGet<unknown>('/politica/indices/confianza-gobierno')
  return parseArray(ConfianzaGobiernoSchema, raw, 'confianza-gobierno')
    .map((p) => ({
      fecha: p.fecha,
      valor: p.valor,
      variacion: p.variacion ?? 0,
    }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export async function fetchConfianzaGobiernoUltimo(): Promise<ConfianzaGobiernoPunto> {
  const raw = await apiGet<unknown>('/politica/indices/confianza-gobierno/ultimo')
  const parsed = ConfianzaGobiernoSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`Invalid confianza-gobierno/ultimo response: ${parsed.error.message}`)
  }
  return {
    fecha: parsed.data.fecha,
    valor: parsed.data.valor,
    variacion: parsed.data.variacion ?? 0,
  }
}

interface SeriesFieldMeta {
  field?: {
    id?: string
    title?: string
    description?: string
    units?: string
    frequency?: string
    time_index_start?: string
    time_index_end?: string
  }
  dataset?: {
    title?: string
    source?: string
  }
}

function pointsFromSeries(points: SeriesPoint[]): Array<{ date: string; value: number }> {
  return points
    .filter((p): p is SeriesPoint & { value: number } => typeof p.value === 'number')
    .map((p) => ({ date: p.date, value: p.value }))
}

function metaFromResponse(
  id: string,
  fallbackName: string,
  meta: unknown[],
): SerieFiscalMeta {
  const entry = meta.find((m) => {
    const field = (m as SeriesFieldMeta)?.field
    return field?.id === id
  }) as SeriesFieldMeta | undefined

  return {
    id,
    title: entry?.field?.title ?? fallbackName,
    description: entry?.field?.description,
    units: entry?.field?.units ?? 'Millones de pesos',
    frequency: entry?.field?.frequency ?? 'R/P1M',
    source: entry?.dataset?.source ?? 'Secretaría de Hacienda, Ministerio de Economía',
    datasetTitle: entry?.dataset?.title,
    startDate: entry?.field?.time_index_start,
    endDate: entry?.field?.time_index_end,
  }
}

function buildSerie(
  id: string,
  name: string,
  points: SeriesPoint[],
  meta: unknown[],
): SerieFiscal {
  return {
    id,
    name,
    points: pointsFromSeries(points),
    meta: metaFromResponse(id, name, meta),
  }
}

export async function fetchResultadoFiscal(): Promise<ResultadoFiscal> {
  const ids = [FISCAL_SERIES.primario, FISCAL_SERIES.financiero, FISCAL_SERIES.intereses]
  const { series, meta } = await seriesGet(ids, { sort: 'asc', metadata: 'full' })
  return {
    label: FISCAL_LABEL,
    primario: buildSerie(
      FISCAL_SERIES.primario,
      'Resultado primario',
      series[0] ?? [],
      meta,
    ),
    financiero: buildSerie(
      FISCAL_SERIES.financiero,
      'Resultado financiero',
      series[1] ?? [],
      meta,
    ),
    intereses: buildSerie(
      FISCAL_SERIES.intereses,
      'Intereses netos',
      series[2] ?? [],
      meta,
    ),
  }
}

/** Rolling 12-month sum of a fiscal series (cash-basis monthly). */
export function rolling12m(
  points: Array<{ date: string; value: number }>,
): Array<{ date: string; value: number }> {
  const out: Array<{ date: string; value: number }> = []
  for (let i = 0; i < points.length; i++) {
    if (i < 11) continue
    let sum = 0
    for (let j = i - 11; j <= i; j++) sum += points[j]!.value
    out.push({ date: points[i]!.date, value: sum })
  }
  return out
}

export function latestPoint(points: Array<{ date: string; value: number }>) {
  if (points.length === 0) return null
  return points[points.length - 1]!
}

export function majorityBloque(bloques: BloqueCount[]): BloqueCount | null {
  return bloques[0] ?? null
}

/** Every bloque tied for the most seats (length > 1 means a tie for first). */
export function topBloques(bloques: BloqueCount[]): BloqueCount[] {
  const max = Math.max(0, ...bloques.map((b) => b.cantidad))
  if (max === 0) return []
  return bloques.filter((b) => b.cantidad === max)
}

/** "A", "A y B", "A, B y C". */
export function joinBloqueNames(bloques: BloqueCount[]): string {
  const names = bloques.map((b) => b.nombre)
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`
}
