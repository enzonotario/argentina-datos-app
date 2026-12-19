/**
 * Pure-function check for national budget conversions.
 * Mirrors helpers in src/features/gobierno/lib/presupuesto.ts.
 * Run: node scripts/check-presupuesto.mjs
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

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

function ejecucionPct(devengado, vigente) {
  if (
    devengado == null ||
    vigente == null ||
    !Number.isFinite(devengado) ||
    !Number.isFinite(vigente) ||
    vigente === 0
  ) {
    return null
  }
  return (devengado / vigente) * 100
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

function shareOfTotal(part, total) {
  if (total == null || total === 0 || !Number.isFinite(part)) return null
  return (part / total) * 100
}

const constant = toConstantPesos(90197486.8201, 389.1458, 596.9479)
assert(constant != null, 'constant conversion exists')
assert(
  almostEqual(constant, 90197486.8201 * (596.9479 / 389.1458), 1e-6),
  `2024→2025 constant got ${constant}`,
)
assert(
  almostEqual(toConstantPesos(123533955.0137, 596.9479, 596.9479), 123533955.0137),
  'same-year constant conversion is identity',
)
assert(toConstantPesos(null, 389.1458, 596.9479) === null, 'null nominal stays null')
assert(toConstantPesos(10, 0, 596.9479) === null, 'zero CER year is null')

const pct = ejecucionPct(123533955.0137, 128573459.6345)
assert(pct != null, 'execution percent exists')
assert(
  almostEqual(pct, (123533955.0137 / 128573459.6345) * 100, 1e-9),
  `execution percent got ${pct}`,
)
assert(ejecucionPct(10, 0) === null, 'zero vigente is null')
assert(ejecucionPct(null, 10) === null, 'null devengado is null')

const perCapita = toPerCapitaPesos(30783054.4467, 17443372)
assert(perCapita != null, 'per capita exists')
assert(
  almostEqual(perCapita, (30783054.4467 * 1_000_000) / 17443372, 1e-6),
  `BA 2025 per capita got ${perCapita}`,
)

const sampleShares = [25, 75].map((part) => shareOfTotal(part, 100))
assert(
  almostEqual(
    sampleShares.reduce((sum, value) => sum + value, 0),
    100,
  ),
  'sample shares sum to 100',
)

const datosRoot = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../esjs-argentina-datos-api/datos/v1/finanzas/presupuesto',
)
const worktreeRoot =
  '/home/enzo/.t3/worktrees/esjs-argentina-datos-api/t3-6b5b0da2-b01aaa586df28eaf/datos/v1/finanzas/presupuesto'
const localRoot = existsSync(join(datosRoot, 'finalidad/index.json'))
  ? datosRoot
  : existsSync(join(worktreeRoot, 'finalidad/index.json'))
    ? worktreeRoot
    : null

if (localRoot) {
  const finalidad = JSON.parse(
    readFileSync(join(localRoot, 'finalidad/index.json'), 'utf8'),
  )
  for (const year of finalidad.serie) {
    const sum = year.finalidades.reduce((acc, item) => acc + item.devengado, 0)
    const shareSum = year.finalidades.reduce(
      (acc, item) => acc + (shareOfTotal(item.devengado, sum) ?? 0),
      0,
    )
    assert(
      Math.abs(shareSum - 100) < 0.05,
      `finalidad shares for ${year.anio} sum to ${shareSum}`,
    )
  }
  const year2025 = JSON.parse(
    readFileSync(join(localRoot, 'provincias/2025/index.json'), 'utf8'),
  )
  const caba = year2025.provincias.find((row) => row.id === '02')
  const cabaPct = ejecucionPct(caba.devengado, caba.vigente)
  assert(cabaPct != null && cabaPct > 0, 'CABA 2025 execution percent')
}

console.log('check-presupuesto: ok')
