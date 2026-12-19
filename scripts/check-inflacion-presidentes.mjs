/**
 * Pure-function check for monthly presidential assignment and cumulative inflation.
 * Run: node --experimental-strip-types --no-warnings scripts/check-inflacion-presidentes.mjs
 */
import {
  acumuladaToIndex,
  buildInflacionPresidenteSeries,
  indexToAcumulada,
  lastNInflacionPresidenteSeries,
  presidentForMonthMajority,
  previousMonthEnd,
} from '../src/features/economia/lib/inflacion-presidentes.ts'

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

const presidentes = [
  { nombre: 'Raúl Alfonsín', inicio: '1983-12-10', fin: '1989-07-08', partido: 'UCR' },
  { nombre: 'Carlos Menem', inicio: '1989-07-08', fin: '1995-07-08', partido: 'PJ' },
  { nombre: 'Carlos Menem', inicio: '1995-07-08', fin: '1999-12-10', partido: 'PJ' },
  {
    nombre: 'Fernando de la Rúa',
    inicio: '1999-12-10',
    fin: '2001-12-21',
    partido: 'Alianza',
  },
  {
    nombre: 'Adolfo Rodríguez Saá',
    inicio: '2001-12-23',
    fin: '2001-12-30',
    partido: 'PJ',
  },
  { nombre: 'Eduardo Duhalde', inicio: '2002-01-02', fin: '2003-05-25', partido: 'PJ' },
  { nombre: 'Néstor Kirchner', inicio: '2003-05-25', fin: '2007-12-10', partido: 'FPV' },
  {
    nombre: 'Cristina Fernández de Kirchner',
    inicio: '2007-12-10',
    fin: '2011-12-10',
    partido: 'FPV',
  },
  {
    nombre: 'Cristina Fernández de Kirchner',
    inicio: '2011-12-10',
    fin: '2015-12-10',
    partido: 'FPV',
  },
  {
    nombre: 'Mauricio Macri',
    inicio: '2015-12-10',
    fin: '2019-12-10',
    partido: 'Cambiemos',
  },
  {
    nombre: 'Alberto Fernández',
    inicio: '2019-12-10',
    fin: '2023-12-10',
    partido: 'FdT',
  },
  { nombre: 'Javier Milei', inicio: '2023-12-10', fin: null, partido: 'LLA' },
]

assert(
  presidentForMonthMajority('2015-11', presidentes)?.nombre.includes('Cristina'),
  'November 2015 belongs to Cristina Fernández de Kirchner',
)
assert(
  presidentForMonthMajority('2015-12', presidentes)?.nombre === 'Mauricio Macri',
  'Macri starts December 2015 (majority of the month after 10 Dec)',
)
assert(
  presidentForMonthMajority('2019-11', presidentes)?.nombre === 'Mauricio Macri',
  'November 2019 belongs to Macri',
)
assert(
  presidentForMonthMajority('2019-12', presidentes)?.nombre === 'Alberto Fernández',
  'Alberto Fernández starts December 2019',
)
assert(
  presidentForMonthMajority('2023-11', presidentes)?.nombre === 'Alberto Fernández',
  'Fernández ends November 2023',
)
assert(
  presidentForMonthMajority('2023-12', presidentes)?.nombre === 'Javier Milei',
  'Milei starts December 2023',
)
assert(
  previousMonthEnd('2015-12-31') === '2015-11-30',
  'start point is previous month-end',
)

const inflacion = [
  { fecha: '2015-11-30', valor: 2 },
  { fecha: '2015-12-31', valor: 10 },
  { fecha: '2016-01-31', valor: 10 },
  { fecha: '2019-11-30', valor: 4 },
  { fecha: '2019-12-31', valor: 3 },
  { fecha: '2023-11-30', valor: 12 },
  { fecha: '2023-12-31', valor: 25 },
  { fecha: '2024-01-31', valor: 20 },
]

const series = buildInflacionPresidenteSeries(inflacion, presidentes)
const macri = series.find((item) => item.etiqueta === 'Macri')
const alberto = series.find((item) => item.etiqueta === 'Alberto F.')
const milei = series.find((item) => item.etiqueta === 'Milei')

assert(macri, 'Macri series')
assert(
  macri.points[0]?.date === '2015-11-30',
  `Macri start date ${macri.points[0]?.date}`,
)
assert(macri.points[0]?.acumulada === 0, 'Macri starts at 0%')
assert(
  macri.points[1]?.date === '2015-12-31',
  'Macri first assigned month is December 2015',
)
assert(
  Math.abs((macri.points[1]?.acumulada ?? 0) - 10) < 1e-9,
  'first month compounds once',
)
assert(
  Math.abs((macri.points[2]?.acumulada ?? 0) - 21) < 1e-9,
  `prod(1.10, 1.10) - 1 = 21%, got ${macri.points[2]?.acumulada}`,
)
assert(
  macri.points.at(-1)?.date === '2019-11-30',
  'Macri last assigned month is November 2019',
)

assert(alberto, 'Alberto series')
assert(alberto.points[0]?.acumulada === 0, 'Alberto starts at 0%')
assert(alberto.points.at(-1)?.date === '2023-11-30', 'Fernández ends November 2023')

assert(milei, 'Milei series')
assert(milei.points[0]?.date === '2023-11-30', 'Milei 0% point is November 2023')
assert(milei.points[1]?.date === '2023-12-31', 'Milei starts December 2023')
assert(
  milei.points.at(-1)?.date === '2024-01-31',
  'sitting president ends at latest CPI month',
)
assert(milei.fin == null, 'Milei is sitting')

assert(Math.abs(indexToAcumulada(acumuladaToIndex(0)) - 0) < 1e-9, '0% maps to index 1')
assert(Math.abs(acumuladaToIndex(0) - 1) < 1e-9, 'index of 0% is 1')

const last4 = lastNInflacionPresidenteSeries(series, 4)
assert(last4.length <= 4, 'last 4 slice')

console.log(`ok ${series.length} presidential inflation series`)
