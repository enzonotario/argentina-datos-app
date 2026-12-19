/**
 * Pure-function check for the robust choropleth color scale.
 * Mirrors robustAbsCap + robustColorScale in src/lib/choropleth.ts.
 * Run: node scripts/check-choropleth-scale.mjs
 */

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

const ROBUST_CAP_PERCENTILE = 0.9
const ROBUST_MIN_INTENSITY = 0.15

function finiteValues(values) {
  return values.filter((v) => v != null && Number.isFinite(v))
}

function percentileSorted(sorted, p) {
  if (sorted.length === 0) return 0
  const clamped = Math.min(1, Math.max(0, p))
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.floor(clamped * (sorted.length - 1))),
  )
  return sorted[idx]
}

function robustAbsCap(values, percentile = ROBUST_CAP_PERCENTILE) {
  const abs = finiteValues(values)
    .map((value) => Math.abs(value))
    .sort((a, b) => a - b)
  if (abs.length === 0) return 1
  const cap = percentileSorted(abs, percentile)
  if (cap > 0) return cap
  return Math.max(abs[abs.length - 1], 1e-9)
}

function applyMinIntensity(magnitude, minIntensity) {
  if (!(magnitude > 0)) return 0
  return Math.min(1, Math.max(minIntensity, magnitude))
}

function robustColorScale(values, options = {}) {
  const diverging = options.diverging === true
  const minIntensity = options.minIntensity ?? ROBUST_MIN_INTENSITY
  const cap = robustAbsCap(values, options.percentile ?? ROBUST_CAP_PERCENTILE)

  const transform = (value) => {
    if (value == null || !Number.isFinite(value)) return null
    if (value === 0) return 0
    if (diverging) {
      const t = applyMinIntensity(Math.sqrt(Math.abs(value) / cap), minIntensity)
      return value < 0 ? -t : t
    }
    if (value < 0) return 0
    return applyMinIntensity(Math.sqrt(value / cap), minIntensity)
  }

  return {
    cap,
    min: diverging ? -1 : 0,
    max: 1,
    diverging,
    minIntensity,
    transform,
  }
}

// 2025 nominal financial results (millions). BA and SDE are outliers;
// Salta / Córdoba / Neuquén are the small surpluses that used to wash out.
const resultados2025 = [
  -2049562.6469, // Buenos Aires
  775770.9684, // Santiago del Estero
  -255851.8055, // Mendoza
  -241504.5903, // Chaco
  -230577.9519, // Tierra del Fuego
  -224474.6909, // Chubut
  -205119.2392, // CABA
  -159821.4931, // Corrientes
  -147612.8637, // Santa Cruz
  -133839.0019, // Entre Ríos
  -109270.8827, // Río Negro
  67351.8946, // Neuquén
  66395.2414, // Salta
  59992.0948, // Córdoba
  -51686.2163, // Misiones
  -38515.393, // La Rioja
  37254.6953, // San Juan
  36924.0878, // San Luis
  34308.1368, // Formosa
  -33881.4097, // Catamarca
  23926.4436, // Jujuy
  -20023.1517, // Santa Fe
  19461.0974, // Tucumán
  null, // La Pampa
]

const diverging = robustColorScale(resultados2025, { diverging: true })
assert(diverging.cap > 0, 'diverging cap is positive')
assert(diverging.cap < 775770.9684, 'cap ignores the Santiago del Estero outlier')
assert(diverging.min === -1 && diverging.max === 1, 'diverging domain is [-1, 1]')

assert(diverging.transform(null) === null, 'null stays null')
assert(diverging.transform(undefined) === null, 'undefined stays null')
assert(diverging.transform(Number.NaN) === null, 'NaN stays null')
assert(diverging.transform(0) === 0, 'zero stays at the diverging midpoint')

const saltaT = diverging.transform(66395.2414)
const cordobaT = diverging.transform(59992.0948)
const baT = diverging.transform(-2049562.6469)
const sdeT = diverging.transform(775770.9684)
const tinyT = diverging.transform(1)

assert(saltaT > 0, 'Salta surplus stays positive (green)')
assert(cordobaT > 0, 'Córdoba surplus stays positive (green)')
assert(baT < 0, 'Buenos Aires deficit stays negative (red)')
assert(sdeT > 0, 'Santiago del Estero surplus stays positive (green)')
assert(Math.sign(saltaT) === Math.sign(66395.2414), 'sign preserved for surplus')
assert(Math.sign(baT) === Math.sign(-2049562.6469), 'sign preserved for deficit')
assert(Math.abs(tinyT) >= ROBUST_MIN_INTENSITY, 'nonzero values get min intensity')
assert(tinyT > 0, 'tiny surplus is still positive')
assert(diverging.transform(-1) <= -ROBUST_MIN_INTENSITY, 'tiny deficit is still negative')
assert(Math.abs(saltaT) >= ROBUST_MIN_INTENSITY, 'Salta meets min intensity')
assert(Math.abs(cordobaT) >= ROBUST_MIN_INTENSITY, 'Córdoba meets min intensity')
assert(sdeT === 1, 'value at/above cap saturates positive')
assert(baT === -1, 'value at/below -cap saturates negative')
assert(diverging.transform(diverging.cap) === 1, 'cap maps to +1')
assert(diverging.transform(-diverging.cap) === -1, '-cap maps to -1')
assert(diverging.transform(diverging.cap * 4) === 1, 'beyond cap clamps to +1')
assert(diverging.transform(-diverging.cap * 4) === -1, 'beyond -cap clamps to -1')

const sequential = robustColorScale([
  34522844.7668,
  13546590.0408,
  11861922.3501,
  3294558.4566,
  1364783.1415,
  null,
])
assert(sequential.min === 0 && sequential.max === 1, 'sequential domain is [0, 1]')
assert(sequential.transform(null) === null, 'sequential null stays null')
assert(sequential.transform(0) === 0, 'sequential zero stays 0')
assert(
  sequential.transform(1364783.1415) >= ROBUST_MIN_INTENSITY,
  'small sequential value is visible',
)
assert(sequential.transform(34522844.7668) === 1, 'sequential outlier saturates at 1')
assert(
  sequential.transform(sequential.cap * 3) === 1,
  'sequential beyond cap clamps to 1',
)
assert(
  sequential.transform(3294558.4566) > sequential.transform(1364783.1415),
  'sequential order is preserved below the cap',
)

console.log('check-choropleth-scale: ok')
