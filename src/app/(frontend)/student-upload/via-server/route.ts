import { randomUUID } from 'crypto'
import { putObject, storageConfigured } from '@/lib/storage'
import { MAX_VIA_SERVER_BYTES, baseMime, checkStudentSentence, extFor, fail, keyPrefix } from '@/lib/uploads'

export const dynamic = 'force-dynamic'
// Serverless functions get a limited run time; a slow phone upload needs most of it.
export const maxDuration = 60

/**
 * Fallback for when the browser cannot upload straight to storage — typically because the
 * bucket's CORS rules reject the request, which some storage dashboards cannot configure fully.
 * The video is posted to this server instead, which then writes it to storage itself (the same
 * path /storage-check proves works). Slower and limited in size by the hosting platform's
 * request limit, so the direct route stays the default.
 */
export async function POST(req: Request) {
  if (!storageConfigured()) return fail('Video storage is not set up yet. Please tell the school office.', 503)

  const form = await req.formData().catch(() => null)
  const file = form?.get('file')
  const assignmentId = form?.get('assignmentId')
  const sentenceId = form?.get('sentenceId')
  if (!(file instanceof File)) return fail('No recording was received. Please tap Submit again.')
  const mime = baseMime(file.type) || 'video/webm'
  if (!mime.startsWith('video/')) return fail('Only video recordings can be uploaded.')
  if (!file.size) return fail('The recording is empty. Please record again.')
  if (file.size > MAX_VIA_SERVER_BYTES) return fail('The recording is too large to send this way. Please keep it under 15 seconds, or ask the school to check the storage settings.', 413)

  const c = await checkStudentSentence(req, assignmentId, sentenceId)
  if ('error' in c) return c.error
  const { payload, sid, folder, assignment, sentence } = c

  const key = `${keyPrefix(folder, String(assignment.id), String(sentence.id))}${randomUUID()}.${extFor(mime)}`
  try {
    await putObject(key, Buffer.from(await file.arrayBuffer()), mime)
  } catch {
    return fail('The school server could not save the recording to storage. Please tell the school office to check the video storage settings.', 502)
  }

  const version = c.lastVersion + 1
  const video = await payload.create({ collection: 'submission-videos', overrideAccess: true, data: { student: sid, key, mimeType: mime, size: file.size } })
  await payload.create({
    collection: 'submissions', overrideAccess: true,
    data: { student: sid, assignment: assignment.id, sentenceId: String(sentence.id), sentenceText: sentence.text, version, video: video.id, status: 'submitted', submittedAt: new Date().toISOString() },
  })
  await payload.update({
    collection: 'submissions', overrideAccess: true,
    where: { and: [{ student: { equals: sid } }, { assignment: { equals: assignment.id } }, { sentenceId: { equals: String(sentence.id) } }, { status: { equals: 'submitted' } }, { version: { less_than: version } }] },
    data: { status: 'replaced' },
  })
  return Response.json({ ok: true, version }, { headers: { 'Cache-Control': 'private, no-store' } })
}
