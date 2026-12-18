import { useEffect } from 'react'
import { useRouterState } from '@tanstack/react-router'

/**
 * Opina (self-hosted CSAT / feedback surveys).
 *
 * The widget is loaded only by the app layout, never inside `/embed` widgets.
 * The CSAT survey is prompted after the visitor has seen a few distinct pages,
 * at most once every 30 days (the survey's own cooldown also applies).
 */
const OPINA_URL = 'https://opina.enzonotario.me'
const OPINA_PUBLIC_KEY = 'pk_d90xm1as7ri00bxt'
export const OPINA_CSAT_SURVEY_ID = 'srv_e15mwxh7nhnmsw4b'
export const OPINA_PAGE_FEEDBACK_SURVEY_ID = 'srv_q959yvtlfcqz84xl'

const SITE = 'dashboard'
const MIN_DISTINCT_PATHS = 3
const COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000
const PATHS_KEY = `opina:paths:${SITE}:${OPINA_PUBLIC_KEY}`
const LAST_PROMPT_KEY = `opina:last-prompt:${SITE}:${OPINA_PUBLIC_KEY}`

type OpinaApi = {
  prompt: (surveyId?: string) => void
  on: (event: string, handler: (payload?: { surveyId?: string }) => void) => void
}

declare global {
  interface Window {
    Opina?: OpinaApi
  }
}

function loadWidget() {
  if (document.querySelector('script[data-opina-widget]')) return
  const script = document.createElement('script')
  script.src = `${OPINA_URL}/widget.js?v=popover1`
  script.defer = true
  script.dataset.key = OPINA_PUBLIC_KEY
  script.dataset.opinaWidget = ''
  document.body.appendChild(script)
}

function readPaths(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(PATHS_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

function writePaths(paths: string[]) {
  try {
    localStorage.setItem(PATHS_KEY, JSON.stringify(paths.slice(-50)))
  } catch {
    /* ignore quota */
  }
}

function waitForOpina(timeoutMs = 8000): Promise<OpinaApi | null> {
  return new Promise((resolve) => {
    if (window.Opina?.prompt) return resolve(window.Opina)
    const started = Date.now()
    const timer = window.setInterval(() => {
      if (window.Opina?.prompt || Date.now() - started >= timeoutMs) {
        window.clearInterval(timer)
        resolve(window.Opina?.prompt ? window.Opina : null)
      }
    }, 100)
  })
}

let promptedThisSession = false

async function maybePromptCsat(pathname: string) {
  if (promptedThisSession) return
  const paths = new Set(readPaths())
  paths.add(pathname)
  writePaths([...paths])
  if (paths.size < MIN_DISTINCT_PATHS) return

  const last = Number(localStorage.getItem(LAST_PROMPT_KEY) || 0)
  if (last && Date.now() - last < COOLDOWN_MS) return

  const opina = await waitForOpina()
  if (!opina) return

  // Only start the 30-day host cooldown when Opina actually shows the survey.
  promptedThisSession = true
  opina.on('shown', (payload) => {
    if (payload?.surveyId && payload.surveyId !== OPINA_CSAT_SURVEY_ID) return
    try {
      localStorage.setItem(LAST_PROMPT_KEY, String(Date.now()))
    } catch {
      /* ignore */
    }
  })
  opina.prompt(OPINA_CSAT_SURVEY_ID)
}

/** Loads the Opina widget and prompts the CSAT survey on navigation. */
export function useOpina() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  useEffect(() => {
    loadWidget()
  }, [])

  useEffect(() => {
    void maybePromptCsat(pathname)
  }, [pathname])
}
