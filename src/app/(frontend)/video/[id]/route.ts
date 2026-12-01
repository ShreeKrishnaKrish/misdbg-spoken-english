// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import { getPayloadClient } from '@/lib/payload'
import { isPlatformAdmin, relId, schoolIdOf } from '@/lib/access'
import { currentStaffUser } from '@/lib/staff-auth'
import { signedPlaybackUrl, storageConfigured } from '@/lib/storage'
import { STUDENT_COOKIE, readCookie, verifyStudentToken } from '@/lib/student-session'

export const dynamic = 'force-dynamic'

const deny = (status: number) => new Response(status === 404 ? 'Not found' : 'Not allowed', { status, headers: { 'Cache-Control': 'private, no-store' } })

/**
 * Plays a private recording. Allowed for: signed-in staff (/staff) and admins (/admin) of the
 * recording's own school, iYUKNAVA platform admins, or the student who recorded it. Everyone else gets 404/403. The browser is redirected to a
 * signed URL that expires after 10 minutes.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!storageConfigured()) return deny(404)
  const payload = await getPayloadClient()
  const video = await payload.findByID({ collection: 'submission-videos', id, overrideAccess: true, depth: 0, disableErrors: true })
  if (!video?.key) return deny(404)

  const school = relId(video.school)
  const staff = await currentStaffUser()
  let allowed = Boolean(staff && school && staff.school.id === school)
  if (!allowed) {
    const { user } = await payload.auth({ headers: req.headers }).catch(() => ({ user: null }))
    allowed = user?.collection === 'admins' && (isPlatformAdmin(user) || (Boolean(school) && schoolIdOf(user) === school))
  }
  if (!allowed) {
    const sid = verifyStudentToken(readCookie(req.headers.get('cookie'), STUDENT_COOKIE), payload.secret)
    const owner = typeof video.student === 'object' && video.student ? String(video.student.id) : String(video.student)
    allowed = Boolean(sid) && sid === owner
  }
  if (!allowed) return deny(403)

  const url = await signedPlaybackUrl(video.key)
  return new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } })
}
