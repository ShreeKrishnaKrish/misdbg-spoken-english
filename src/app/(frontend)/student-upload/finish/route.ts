import { deleteObject, headObject } from '@/lib/storage'
import { MAX_VIDEO_BYTES, checkStudentSentence, fail, keyPrefix, mimeForKey } from '@/lib/uploads'

export const dynamic = 'force-dynamic'

/** Step 2: after the browser has uploaded the file, verify it and record the new submission version. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { assignmentId?: unknown; sentenceId?: unknown; key?: unknown } | null
  const c = await checkStudentSentence(req, body?.assignmentId, body?.sentenceId)
  if ('error' in c) return c.error
  const { payload, sid, assignment, sentence } = c

  // Never trust the key from the browser: it must sit under this student's own prefix.
  const key = typeof body?.key === 'string' ? body.key : ''
  if (!key.startsWith(keyPrefix(c.folder, String(assignment.id), String(sentence.id))) || key.includes('..') || key.length > 300) return fail('Invalid upload.', 400)

  const obj = await headObject(key)
  if (!obj) return fail('The upload did not finish. Please tap Submit again.', 400)
  // The type comes from the key this server generated, not from the uploaded object's own
  // headers, which the browser no longer sets (see signedUploadUrl).
  const mime = mimeForKey(key)
  if (obj.size === 0 || obj.size > MAX_VIDEO_BYTES) {
    await deleteObject(key).catch(() => {})
    return fail(obj.size > MAX_VIDEO_BYTES ? 'The recording is too large. Please keep it under 30 seconds.' : 'The recording was empty. Please record again.', 400)
  }

  // A double-tap on Submit must not create two versions for the same file.
  const { totalDocs: already } = await payload.count({ collection: 'submission-videos', overrideAccess: true, where: { key: { equals: key } } })
  if (already) return Response.json({ ok: true, version: c.lastVersion })

  const version = c.lastVersion + 1
  const video = await payload.create({ collection: 'submission-videos', overrideAccess: true, data: { student: sid, key, mimeType: mime, size: obj.size } })
  await payload.create({
    collection: 'submissions', overrideAccess: true,
    data: { student: sid, assignment: assignment.id, sentenceId: String(sentence.id), sentenceText: sentence.text, version, video: video.id, status: 'submitted', submittedAt: new Date().toISOString() },
  })
  // Older attempts still waiting for review are now out of date.
  await payload.update({
    collection: 'submissions', overrideAccess: true,
    where: { and: [{ student: { equals: sid } }, { assignment: { equals: assignment.id } }, { sentenceId: { equals: String(sentence.id) } }, { status: { equals: 'submitted' } }, { version: { less_than: version } }] },
    data: { status: 'replaced' },
  })
  return Response.json({ ok: true, version }, { headers: { 'Cache-Control': 'private, no-store' } })
}
