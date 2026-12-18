import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export interface EmbedModeValue {
  targetPanel: string
  portalRoot: HTMLElement | null
  found: boolean
  markFound: () => void
}

const EmbedModeContext = createContext<EmbedModeValue | null>(null)

export function EmbedModeProvider({
  targetPanel,
  portalRoot,
  children,
}: {
  targetPanel: string
  portalRoot: HTMLElement | null
  children: ReactNode
}) {
  const [found, setFound] = useState(false)
  const markFound = useCallback(() => setFound(true), [])

  const value = useMemo(
    () => ({ targetPanel, portalRoot, found, markFound }),
    [targetPanel, portalRoot, found, markFound],
  )

  return (
    <EmbedModeContext.Provider value={value}>{children}</EmbedModeContext.Provider>
  )
}

export function useEmbedMode(): EmbedModeValue | null {
  return useContext(EmbedModeContext)
}
