import { randomUUID } from 'crypto'
import { storageConfigured, signedUploadUrl } from '@/lib/storage'
import { MAX_VIDEO_BYTES, baseMime, checkStudentSentence, extFor, fail, keyPrefix } from '@/lib/uploads'

export const dynamic = 'force-dynamic'

/**
 * Step 1 of a recording upload. The server checks the student and sentence, then returns a
 * short-lived signed URL so the browser uploads the video straight to private storage.
 * (Vercel functions cannot receive request bodies larger than ~4.5 MB, so videos must not pass through them.)
 */
export async function POST(req: Request) {
  if (!storageConfigured()) return fail('Video storage is not set up yet. Please tell the school office.', 503)
  const body = await req.json().catch(() => null) as { assignmentId?: unknown; sentenceId?: unknown; mimeType?: unknown; size?: unknown } | null
  const mime = baseMime(body?.mimeType)
  const size = Number(body?.size)
  if (!mime.startsWith('video/')) return fail('Only video recordings can be uploaded.')
  if (!Number.isFinite(size) || size <= 0) return fail('The recording is empty. Please record again.')
  if (size > MAX_VIDEO_BYTES) return fail('The recording is too large. Please keep it under 30 seconds.', 413)

  const c = await checkStudentSentence(req, body?.assignmentId, body?.sentenceId)
  if ('error' in c) return c.error

  const key = `${keyPrefix(c.folder, String(c.assignment.id), String(c.sentence.id))}${randomUUID()}.${extFor(mime)}`
  const url = await signedUploadUrl(key, mime)
  return Response.json({ ok: true, key, url, contentType: mime }, { headers: { 'Cache-Control': 'private, no-store' } })
}
