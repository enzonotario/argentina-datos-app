/**
 * Sanity check for mergeDolarHistoryWithLive + dolarVar1dPct.
 * Mirrors src/services/economia.ts (keep in sync when changing merge/Δ1D).
 * Run: node scripts/check-dolar-merge.mjs
 */

function fechaArgentinaFromIso(iso) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso))
}

function sortByFechaAsc(items) {
  return [...items].sort((a, b) => a.fecha.localeCompare(b.fecha))
}

function livePointFromActual(live) {
  return {
    casa: live.casa,
    compra: live.compra,
    venta: live.venta,
    fecha: fechaArgentinaFromIso(live.fechaActualizacion),
    live: true,
    fechaActualizacion: live.fechaActualizacion,
  }
}

function mergeDolarHistoryWithLive(history, live) {
  if (!live) return history
  const point = livePointFromActual(live)
  const sorted = sortByFechaAsc(history)
  const tipFecha = sorted[sorted.length - 1]?.fecha
  const base =
    tipFecha && point.fecha < tipFecha
      ? sorted.filter((p) => p.fecha <= point.fecha)
      : sorted
  const idx = base.findIndex((p) => p.fecha === point.fecha)
  if (idx >= 0) {
    const next = [...base]
    next[idx] = point
    return next
  }
  return sortByFechaAsc([...base, point])
}

function previousDolarPointByFecha(points, fecha) {
  let prev = null
  for (const p of sortByFechaAsc(points)) {
    if (p.fecha < fecha) prev = p
  }
  return prev
}

function dolarVar1dPct(points) {
  const sorted = sortByFechaAsc(points)
  if (sorted.length === 0) return null
  const last = sorted[sorted.length - 1]
  const prev = previousDolarPointByFecha(sorted, last.fecha)
  if (!prev || prev.venta === 0) return null
  return ((last.venta - prev.venta) / prev.venta) * 100
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

// 1) Live older than tip (oficial Fri stamp vs Sat/Sun carry-forward):
//    trim forward-fill so live is tip; Δ1D vs day before live.
{
  const history = [
    { casa: 'oficial', compra: 1600, venta: 1650, fecha: '2026-12-10' },
    { casa: 'oficial', compra: 1605, venta: 1655, fecha: '2026-12-11' },
    { casa: 'oficial', compra: 1605, venta: 1655, fecha: '2026-12-12' },
    { casa: 'oficial', compra: 1605, venta: 1655, fecha: '2026-12-13' },
  ]
  const live = {
    casa: 'oficial',
    compra: 1605,
    venta: 1655,
    fechaActualizacion: '2026-12-11T18:55:00.000Z',
  }
  const merged = mergeDolarHistoryWithLive(history, live)
  assert(merged.at(-1).fecha === '2026-12-11', 'stale live should become tip')
  assert(merged.at(-1).live === true, 'tip should be marked live')
  assert(merged.length === 2, 'carry-forward days after live fecha dropped')
  const pct = dolarVar1dPct(merged)
  assert(pct != null && Math.abs(pct - ((1655 - 1650) / 1650) * 100) < 1e-9, `oficial Δ1D got ${pct}`)
}

// 2) Same-day live replaces tip; Δ1D uses strictly earlier fecha (not same day).
{
  const history = [
    { casa: 'blue', compra: 1650, venta: 1670, fecha: '2026-12-11' },
    { casa: 'blue', compra: 1660, venta: 1680, fecha: '2026-12-12' },
    { casa: 'blue', compra: 1660, venta: 1680, fecha: '2026-12-13' },
  ]
  const live = {
    casa: 'blue',
    compra: 1665,
    venta: 1685,
    fechaActualizacion: '2026-12-13T21:01:00.000Z',
  }
  const merged = mergeDolarHistoryWithLive(history, live)
  assert(merged.length === 3, 'same-day replace keeps length')
  assert(merged.at(-1).venta === 1685 && merged.at(-1).live, 'live replaces tip')
  const pct = dolarVar1dPct(merged)
  const expected = ((1685 - 1680) / 1680) * 100
  assert(pct != null && Math.abs(pct - expected) < 1e-9, `blue Δ1D got ${pct}, want ${expected}`)
}

// 3) Same-fecha duplicates: still pick prev with fecha < latest.
{
  const points = [
    { casa: 'bolsa', compra: 1, venta: 100, fecha: '2026-12-12' },
    { casa: 'bolsa', compra: 1, venta: 100, fecha: '2026-12-13' },
    { casa: 'bolsa', compra: 1, venta: 110, fecha: '2026-12-13', live: true },
  ]
  const pct = dolarVar1dPct(points)
  assert(pct != null && Math.abs(pct - 10) < 1e-9, `dup-fecha Δ1D got ${pct}`)
}

// 4) Equal venta vs previous calendar day → 0% (do not skip plateaus).
{
  const history = [
    { casa: 'blue', compra: 1650, venta: 1670, fecha: '2026-12-11' },
    { casa: 'blue', compra: 1660, venta: 1680, fecha: '2026-12-12' },
    { casa: 'blue', compra: 1660, venta: 1680, fecha: '2026-12-13' },
  ]
  const live = {
    casa: 'blue',
    compra: 1660,
    venta: 1680,
    fechaActualizacion: '2026-12-13T21:01:00.000Z',
  }
  const merged = mergeDolarHistoryWithLive(history, live)
  const pct = dolarVar1dPct(merged)
  assert(pct != null && Math.abs(pct) < 1e-9, `flat day Δ1D got ${pct}, want 0`)
}

console.log('ok: merge + Δ1D sanity checks passed')
