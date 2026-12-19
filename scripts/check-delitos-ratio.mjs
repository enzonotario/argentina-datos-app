/**
 * Pure-function check for crime KPI year-over-year variation formatting.
 * Mirrors ratioChange + formatRatioChange in src/features/territorio/lib/delitos.ts.
 * Run: node scripts/check-delitos-ratio.mjs
 */

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function ratioChange(current, previous) {
  if (
    current == null ||
    previous == null ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous) ||
    previous === 0
  ) {
    return undefined
  }
  return (current - previous) / previous
}

function formatRatioChange(ratio) {
  if (!Number.isFinite(ratio)) return '—'
  const formatted = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  }).format(ratio * 100)
  return `${formatted} %`
}

const saltaHechos = ratioChange(172643, 158702)
assert(saltaHechos != null, 'Salta 2025/2024 ratio exists')
assert(
  formatRatioChange(saltaHechos) === '+8,8 %',
  `Salta hechos variation got ${formatRatioChange(saltaHechos)}, want +8,8 %`,
)

const victimas = ratioChange(23576, 21763)
assert(
  formatRatioChange(victimas) === '+8,3 %',
  `Salta victimas variation got ${formatRatioChange(victimas)}`,
)

assert(formatRatioChange(0) === '0,0 %', 'zero change')
assert(formatRatioChange(-0.012) === '-1,2 %', 'negative one decimal')
assert(ratioChange(10, 0) === undefined, 'zero previous is undefined')
assert(ratioChange(null, 10) === undefined, 'null current is undefined')

console.log('check-delitos-ratio: ok')
