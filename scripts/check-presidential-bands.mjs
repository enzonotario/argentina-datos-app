/**
 * Pure-function check for presidential band edges on a monthly category axis.
 * Run: node --experimental-strip-types --no-warnings scripts/check-presidential-bands.mjs
 */
import {
  bandCategorySpan,
  etiquetaMandato,
  mandatosEnSerie,
} from '../src/features/gobierno/lib/mandatos.ts'

function monthEndAxis(fromYm, toYm) {
  const [fy, fm] = fromYm.split('-').map(Number)
  const [ty, tm] = toYm.split('-').map(Number)
  const fechas = []
  let y = fy
  let m = fm
  while (y < ty || (y === ty && m <= tm)) {
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
    fechas.push(`${y}-${String(m).padStart(2, '0')}-${String(last).padStart(2, '0')}`)
    m += 1
    if (m === 13) {
      m = 1
      y += 1
    }
  }
  return fechas
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function bandByEtiqueta(mandatos, etiqueta, inicio) {
  const found = mandatos.find(
    (item) => item.etiqueta === etiqueta && (inicio == null || item.inicio === inicio),
  )
  assert(found, `missing band ${etiqueta}${inicio ? ` (${inicio})` : ''}`)
  return found
}

const presidentes = [
  { nombre: 'Raúl Alfonsín', inicio: '1983-12-10', fin: '1989-07-08', partido: 'UCR' },
  { nombre: 'Carlos Menem', inicio: '1989-07-08', fin: '1995-07-08', partido: 'PJ' },
  { nombre: 'Carlos Menem', inicio: '1995-07-08', fin: '1999-12-10', partido: 'PJ' },
  { nombre: 'Fernando de la Rúa', inicio: '1999-12-10', fin: '2001-12-21', partido: 'Alianza' },
  { nombre: 'Adolfo Rodríguez Saá', inicio: '2001-12-23', fin: '2001-12-30', partido: 'PJ' },
  { nombre: 'Eduardo Duhalde', inicio: '2002-01-02', fin: '2003-05-25', partido: 'PJ' },
  { nombre: 'Néstor Kirchner', inicio: '2003-05-25', fin: '2003-12-10', partido: 'PJ' },
  { nombre: 'Néstor Kirchner', inicio: '2003-12-10', fin: '2007-12-10', partido: 'FPV' },
  { nombre: 'Cristina Fernández de Kirchner', inicio: '2007-12-10', fin: '2011-12-10', partido: 'FPV' },
  { nombre: 'Cristina Fernández de Kirchner', inicio: '2011-12-10', fin: '2015-12-10', partido: 'FPV' },
  { nombre: 'Mauricio Macri', inicio: '2015-12-10', fin: '2019-12-10', partido: 'Cambiemos' },
  { nombre: 'Alberto Fernández', inicio: '2019-12-10', fin: '2023-12-10', partido: 'FdT' },
  { nombre: 'Javier Milei', inicio: '2023-12-10', fin: null, partido: 'LLA' },
]

const fechas = monthEndAxis('1983-01', '2026-11')
const mandatos = mandatosEnSerie(presidentes, fechas)

assert(etiquetaMandato('Fernando de la Rúa', '1999-12-10') === 'De la Rúa', 'De la Rúa label')
assert(etiquetaMandato('Cristina Fernández de Kirchner', '2007-12-10') === 'Cristina F. I', 'CFK I')
assert(etiquetaMandato('Cristina Fernández de Kirchner', '2011-12-10') === 'Cristina F. II', 'CFK II')

const expected = [
  { etiqueta: 'Alfonsín', inicio: '1983-12-10', start: '1983-12-31', endExclusive: '1989-07-31' },
  { etiqueta: 'Menem', inicio: '1989-07-08', start: '1989-07-31', endExclusive: '1995-07-31' },
  { etiqueta: 'De la Rúa', inicio: '1999-12-10', start: '1999-12-31', endExclusive: '2001-12-31' },
  { etiqueta: 'Kirchner', inicio: '2003-05-25', start: '2003-05-31', endExclusive: '2003-12-31' },
  { etiqueta: 'Milei', inicio: '2023-12-10', start: '2023-12-31', endExclusive: undefined },
]

for (const item of expected) {
  const band = bandByEtiqueta(mandatos, item.etiqueta, item.inicio)
  assert(band.inicioSerie === item.start, `${item.etiqueta} start ${band.inicioSerie} != ${item.start}`)
  assert(
    band.finExclusiveSerie === item.endExclusive,
    `${item.etiqueta} exclusive end ${band.finExclusiveSerie} != ${item.endExclusive}`,
  )
  const span = bandCategorySpan(fechas, band)
  assert(span, `${item.etiqueta} span`)
  assert(fechas[span.start] === item.start, `${item.etiqueta} span start`)
  if (item.endExclusive) {
    assert(fechas[span.endExclusive] === item.endExclusive, `${item.etiqueta} span exclusive`)
  } else {
    assert(span.endExclusive === fechas.length, `${item.etiqueta} last span`)
  }
}

const occupied = new Map()
for (const band of mandatos) {
  const span = bandCategorySpan(fechas, band)
  assert(span, `span for ${band.etiqueta}`)
  for (let i = span.start; i < span.endExclusive; i++) {
    const prev = occupied.get(i)
    assert(!prev, `overlap at ${fechas[i]}: ${prev} and ${band.etiqueta}`)
    occupied.set(i, band.etiqueta)
  }
}

const alberto = bandByEtiqueta(mandatos, 'Alberto F.', '2019-12-10')
const milei = bandByEtiqueta(mandatos, 'Milei', '2023-12-10')
assert(alberto.finSerie === '2023-11-30', `Alberto last month ${alberto.finSerie}`)
assert(alberto.finExclusiveSerie === '2023-12-31', 'Alberto half-open end')
assert(milei.inicioSerie === '2023-12-31', 'Milei starts December 2023 month-end')
assert(alberto.finExclusiveSerie === milei.inicioSerie, 'Alberto/Milei share the half-open boundary')

console.log(`ok ${mandatos.length} bands on ${fechas.length} monthly categories`)
