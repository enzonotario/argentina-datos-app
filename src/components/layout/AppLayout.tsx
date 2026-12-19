import type { ReactNode } from 'react'
import { AppHeader } from '@/components/layout/AppHeader'
import { OpinaPageFeedback } from '@/components/layout/OpinaPageFeedback'
import { PageNeighbors } from '@/components/layout/PageNeighbors'
import { useDocumentTitle } from '@/features/search/use-document-title'
import { usePanelFocus } from '@/features/search/use-panel-focus'
import { useOpina } from '@/lib/opina'

export function AppLayout({ children }: { children: ReactNode }) {
  usePanelFocus()
  useDocumentTitle()
  useOpina()

  return (
    <div className="bg-background min-h-svh">
      <AppHeader />
      <main className="mx-auto max-w-[1400px] px-3 py-3">{children}</main>
      <PageNeighbors />
      <OpinaPageFeedback />
    </div>
  )
}
