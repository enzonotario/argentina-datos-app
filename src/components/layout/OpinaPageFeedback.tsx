import { useRouterState } from '@tanstack/react-router'
import { OPINA_PAGE_FEEDBACK_SURVEY_ID } from '@/lib/opina'

/**
 * Inline Opina “helpful” page-feedback slot.
 *
 * The widget watches the DOM with MutationObserver, so SPA navigations that
 * remount this node (via pathname key) get a fresh mount keyed to the current
 * URL. Keep this out of `/embed` by only rendering it from AppLayout.
 */
export function OpinaPageFeedback() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  return (
    <div className="mx-auto mt-8 max-w-xl border-border border-t pt-6">
      <div key={pathname} data-opina-slot={OPINA_PAGE_FEEDBACK_SURVEY_ID} />
    </div>
  )
}
