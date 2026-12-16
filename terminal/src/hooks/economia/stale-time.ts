/** Cache windows matched to source update frequency. */
export const STALE = {
  /** CPI, EMAE — monthly releases */
  monthly: 24 * 60 * 60 * 1000,
  /** FX history, reserves, risk history — business-daily */
  daily: 15 * 60 * 1000,
  /** Risk actual, CER bonds — intraday refresh */
  intraday: 2 * 60 * 1000,
  /** DolarApi live FX quotes */
  live: 60 * 1000,
} as const

/** Background refetch for live FX quotes. */
export const LIVE_REFETCH_INTERVAL = 5 * 60 * 1000
