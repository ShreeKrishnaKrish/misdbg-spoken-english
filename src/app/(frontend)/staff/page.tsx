import type { Metadata } from 'next'
import AdminApp from '../_components/AdminApp'

export const metadata: Metadata = {
  title: 'Admin · MIS Spoken English',
  robots: { index: false, follow: false },
}
// Large roster imports can take longer than the default function time limit.
export const maxDuration = 60

export default function StaffPage() {
  return <AdminApp />
}
