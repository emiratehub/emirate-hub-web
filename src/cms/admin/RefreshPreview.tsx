'use client'

import { useDocumentEvents, useDocumentInfo } from '@payloadcms/ui'
import { useEffect, useRef } from 'react'

/**
 * #214: keeps the preview panel in step with the form. Payload refreshes the panel with a "document event",
 * but it doesn't send one after "Revert to published", and after an autosave it only sends it at the end of
 * a second request that can be cut short by more typing. So this sends the same event whenever a save is
 * recorded (`lastUpdateTime`) and when the unpublished changes drop to none (a revert). An extra refresh
 * is harmless: the panel just reloads the page's data.
 */
export const RefreshPreview = () => {
  const { collectionSlug, globalSlug, id, lastUpdateTime, unpublishedVersionCount } = useDocumentInfo()
  const { reportUpdate } = useDocumentEvents()
  const before = useRef({ lastUpdateTime, unpublishedVersionCount })

  useEffect(() => {
    const saved = lastUpdateTime !== before.current.lastUpdateTime
    const reverted = before.current.unpublishedVersionCount > 0 && unpublishedVersionCount === 0
    before.current = { lastUpdateTime, unpublishedVersionCount }
    if (saved || reverted) reportUpdate({ entitySlug: collectionSlug ?? globalSlug ?? '', id, operation: 'update', updatedAt: new Date().toISOString() })
  }, [lastUpdateTime, unpublishedVersionCount, collectionSlug, globalSlug, id, reportUpdate])

  return null
}
