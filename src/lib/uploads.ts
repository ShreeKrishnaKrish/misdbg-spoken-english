// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import 'server-only'
import { getPayloadClient } from './payload'
import { STUDENT_COOKIE, readCookie, verifyStudentToken } from './student-session'
import { relId } from './access'
import { schoolById, storagePrefix, type SchoolCtx } from './school'
import { messageFor, spokenEnglishAccess } from './entitlements'

export const MAX_VIDEO_BYTES = 60 * 1024 * 1024
// The fallback route passes the file through the server, so it is bound by the hosting
// platform's request-body limit (Vercel: ~4.5 MB). Kept a little under that.
export const MAX_VIA_SERVER_BYTES = 4 * 1024 * 1024
export const fail = (error: string, status = 400) => Response.json({ ok: false, error }, { status, headers: { 'Cache-Control': 'private, no-store' } })

const EXT: Record<string, string> = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/x-matroska': 'mkv', 'video/3gpp': '3gp' }
export const baseMime = (t: unknown) => (typeof t === 'string' ? t.split(';')[0].trim().toLowerCase() : '')
export const extFor = (mime: string) => EXT[mime] ?? 'webm'
/**
 * The video type, worked out from the extension this server put in the key at the start of the
 * upload. The browser does not send a Content-Type header (see signedUploadUrl), so the stored
 * object's own type is unreliable — but the key was built here from an already-validated type,
 * so it is the trustworthy source.
 */
const MIME_BY_EXT: Record<string, string> = Object.fromEntries(Object.entries(EXT).map(([mime, ext]) => [ext, mime]))
export const mimeForKey = (key: string) => MIME_BY_EXT[key.split('.').pop()?.toLowerCase() ?? ''] ?? 'video/webm'
const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x'
/**
 * Each student's private folder in the bucket, e.g.
 *   students/laxmipur/class-6/roll-12-3f9a1c2e/<assignment>/<sentence>/<random>.webm      (Manas)
 *   schools/abc/students/b1/class-6/roll-12-3f9a1c2e/<assignment>/<sentence>/<random>.webm (other schools)
 * The short id suffix keeps two records with the same roll number apart. The bucket is private:
 * files can only be opened through the app's access-checked /video link.
 */
export const studentFolder = (st: { id: string | number; branch: string; className: string; admissionNumber: string }, school: SchoolCtx) =>
  `${storagePrefix(school)}students/${slug(st.branch)}/${slug(st.className)}/roll-${slug(st.admissionNumber)}-${String(st.id).replace(/-/g, '').slice(0, 8)}/`
export const keyPrefix = (folder: string, assignmentId: string, sentenceId: string) => `${folder}${assignmentId}/${sentenceId}/`

/**
 * Shared checks for starting and finishing an upload: signed-in active student of an active
 * school that has Spoken English in its plan, assignment from the same school and published
 * for their branch and class, sentence exists and is not yet accepted.
 */
export async function checkStudentSentence(req: Request, assignmentId: unknown, sentenceId: unknown) {
  const payload = await getPayloadClient()
  const sid = verifyStudentToken(readCookie(req.headers.get('cookie'), STUDENT_COOKIE), payload.secret)
  if (!sid) return { error: fail('Your session has ended. Please log in again.', 401) }
  const student = await payload.findByID({ collection: 'students', id: sid, overrideAccess: true, depth: 0, disableErrors: true })
  if (!student || student.active === false) return { error: fail('Your session has ended. Please log in again.', 401) }
  const school = await schoolById(student.school)
  if (!school || !school.active) return { error: fail('Your session has ended. Please log in again.', 401) }
  const access = await spokenEnglishAccess(school)
  if (!access.allowed) return { error: fail(messageFor(access, 'student'), 403) }
  if (typeof assignmentId !== 'string' || typeof sentenceId !== 'string' || !assignmentId || !sentenceId || assignmentId.length > 100 || sentenceId.length > 100) return { error: fail('Missing recording details.') }

  const a = await payload.findByID({ collection: 'assignments', id: assignmentId, overrideAccess: true, depth: 0, disableErrors: true })
  if (!a || relId(a.school) !== school.id || a.status !== 'published' || !a.branches?.includes(student.branch) || !a.classes?.includes(student.className)) return { error: fail('This assignment is not open for you.', 403) }
  const sentence = a.sentences?.find(x => String(x.id) === sentenceId)
  if (!sentence) return { error: fail('Sentence not found.', 404) }

  const { docs: prev } = await payload.find({
    collection: 'submissions', overrideAccess: true, depth: 0, limit: 1, sort: '-version',
    where: { and: [{ school: { equals: school.id } }, { student: { equals: sid } }, { assignment: { equals: a.id } }, { sentenceId: { equals: sentenceId } }] },
    select: { version: true, status: true },
  })
  if (prev[0]?.status === 'accepted') return { error: fail('Your teacher already accepted this sentence.', 409) }
  return { payload, sid: String(sid), school, folder: studentFolder(student, school), assignment: a, sentence, lastVersion: prev[0]?.version ?? 0 }
}
