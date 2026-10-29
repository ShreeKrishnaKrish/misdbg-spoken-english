'use client'
import { useDocumentInfo } from '@payloadcms/ui'

// Admin-panel helper: opens the private recording through the access-checked /video route.
export function WatchVideoLink() {
  const { id } = useDocumentInfo()
  if (!id) return null
  return (
    <p style={{ margin: '1rem 0' }}>
      <a href={`/video/${id}`} target="_blank" rel="noreferrer">▶ Watch this recording</a>
      
    </p>
  )
}
