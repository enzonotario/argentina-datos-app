/**
 * Pure-function check for provincial fiscal unit conversions.
 * Mirrors toConstantPesos + toPerCapitaPesos in
 * src/features/territorio/lib/ejecucion-provincial.ts.
 * Run: node scripts/check-ejecucion-unidades.mjs
 */

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function almostEqual(a, b, eps = 1e-6) {
  return Math.abs(a - b) <= eps
}

function toConstantPesos(value, cerYear, cerRef) {
  if (
    value == null ||
    cerYear == null ||
    cerRef == null ||
    !Number.isFinite(value) ||
    !Number.isFinite(cerYear) ||
    !Number.isFinite(cerRef) ||
    cerYear === 0
  ) {
    return null
  }
  return value * (cerRef / cerYear)
}

function toPerCapitaPesos(valueMillions, poblacion) {
  if (
    valueMillions == null ||
    poblacion == null ||
    !Number.isFinite(valueMillions) ||
    !Number.isFinite(poblacion) ||
    poblacion <= 0
  ) {
    return null
  }
  return (valueMillions * 1_000_000) / poblacion
}

// CABA 2005 ingresosTotales → constant 2024 pesos via cerPromedioAnio.
const caba2005 = toConstantPesos(6238.0953, 1.6277, 389.1458)
assert(caba2005 != null, 'constant conversion exists')
assert(
  almostEqual(caba2005, 6238.0953 * (389.1458 / 1.6277), 1e-6),
  `CABA 2005 constant got ${caba2005}`,
)

const sameYear = toConstantPesos(9524115.2905, 389.1458, 389.1458)
assert(
  almostEqual(sameYear, 9524115.2905),
  'same-year constant conversion is identity',
)

assert(toConstantPesos(null, 1.6277, 389.1458) === null, 'null nominal stays null')
assert(toConstantPesos(10, 0, 389.1458) === null, 'zero CER year is null')

// CABA 2024 ingresosTotales per capita (plain pesos).
const perCapita = toPerCapitaPesos(9524115.2905, 3093735)
assert(perCapita != null, 'per capita exists')
assert(
  almostEqual(perCapita, (9524115.2905 * 1_000_000) / 3093735, 1e-6),
  `CABA 2024 per capita got ${perCapita}`,
)

assert(toPerCapitaPesos(100, null) === null, 'null population is null')
assert(toPerCapitaPesos(100, 0) === null, 'zero population is null')
assert(toPerCapitaPesos(null, 1000) === null, 'null amount is null')

const constantThenCapita = toPerCapitaPesos(
  toConstantPesos(6238.0953, 1.6277, 389.1458),
  3028481,
)
assert(constantThenCapita != null, 'constant then per capita exists')

console.log('check-ejecucion-unidades: ok')
