import { Outlet, useRouterState } from '@tanstack/react-router'
import { AppLayout } from '@/components/layout/AppLayout'
import { PanelKeyProvider } from '@/features/embed/PanelKeyContext'

export function RootLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const isEmbed = pathname === '/embed' || pathname.startsWith('/embed/')

  if (isEmbed) {
    return <Outlet />
  }

  return (
    <AppLayout>
      <PanelKeyProvider key={pathname}>
        <Outlet />
      </PanelKeyProvider>
    </AppLayout>
  )
}
