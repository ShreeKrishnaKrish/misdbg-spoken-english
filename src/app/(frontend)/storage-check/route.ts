import 'server-only'
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { currentStaffUser } from '@/lib/staff-auth'

// Diagnostic page for admins: tries one small write to the configured storage bucket, from the
// server side (bypassing CORS), and reports plainly what worked or what the storage returned.
// Mounted under /staff/storage-check (visible only to signed-in staff/admin) so a teacher can
// quickly see whether the "video storage is not set up" problem is the keys, the endpoint, the
// bucket name, or something else.
export const dynamic = 'force-dynamic'

type Line = { ok: boolean; label: string; detail?: string }

export async function GET() {
  const session = await currentStaffUser()
  if (!session) return new Response('Not allowed', { status: 403, headers: { 'Content-Type': 'text/plain' } })

  const lines: Line[] = []
  const check = (ok: boolean, label: string, detail?: string) => { lines.push({ ok, label, detail }) }

  const { S3_BUCKET, S3_REGION, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env
  check(Boolean(S3_BUCKET), 'S3_BUCKET is set', S3_BUCKET ? `"${S3_BUCKET}"` : 'missing')
  check(Boolean(S3_ENDPOINT), 'S3_ENDPOINT is set', S3_ENDPOINT || 'missing')
  check(Boolean(S3_ACCESS_KEY_ID), 'S3_ACCESS_KEY_ID is set', S3_ACCESS_KEY_ID ? `${S3_ACCESS_KEY_ID.slice(0, 4)}…${S3_ACCESS_KEY_ID.slice(-4)} (${S3_ACCESS_KEY_ID.length} chars)` : 'missing')
  check(Boolean(S3_SECRET_ACCESS_KEY), 'S3_SECRET_ACCESS_KEY is set', S3_SECRET_ACCESS_KEY ? `${S3_SECRET_ACCESS_KEY.length} chars` : 'missing')
  check(Boolean(S3_REGION), 'S3_REGION is set', S3_REGION || 'not set (that is fine)')

  if (S3_ENDPOINT) {
    const withScheme = S3_ENDPOINT.startsWith('http') ? S3_ENDPOINT : `https://${S3_ENDPOINT}`
    const b2 = withScheme.match(/s3\.([a-z0-9-]+)\.backblazeb2\.com/i)?.[1]
    check(withScheme.startsWith('https://'), 'S3_ENDPOINT starts with https://', withScheme)
    if (b2) check(true, 'Detected Backblaze B2', `region "${b2}"`)
  }

  if (S3_BUCKET && S3_ENDPOINT && S3_ACCESS_KEY_ID && S3_SECRET_ACCESS_KEY) {
    try {
      const b2Region = S3_ENDPOINT?.match(/s3\.([a-z0-9-]+)\.backblazeb2\.com/i)?.[1]
      const region = S3_REGION && S3_REGION !== 'auto' ? S3_REGION : b2Region ?? 'auto'
      const endpoint = S3_ENDPOINT.startsWith('http') ? S3_ENDPOINT : `https://${S3_ENDPOINT}`
      const client = new S3Client({
        region, endpoint, forcePathStyle: true,
        credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
      })
      const key = `_diagnostic/${Date.now()}.txt`
      await client.send(new PutObjectCommand({ Bucket: S3_BUCKET, Key: key, Body: 'storage self-check', ContentType: 'text/plain' }))
      check(true, 'Wrote a 1-line test file to the bucket', key)
      try { await client.send(new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: key })); check(true, 'Deleted the test file', key) }
      catch { check(false, 'Could not delete the test file (keys may be read-only)') }
    } catch (e) {
      const err = e as { name?: string; Code?: string; message?: string; $metadata?: { httpStatusCode?: number } }
      const status = err?.$metadata?.httpStatusCode
      const code = err?.Code || err?.name || 'Error'
      const hint = status === 403 ? 'Keys exist but are not allowed on this bucket. Re-create the application key with Read & Write access to this bucket, and update S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY in Vercel, then redeploy.'
        : status === 401 ? 'The keyID or applicationKey is wrong. Check S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY in Vercel for extra spaces or line breaks.'
        : code === 'NoSuchBucket' ? 'That bucket name does not exist on the storage account. Check S3_BUCKET matches the bucket in Backblaze exactly.'
        : code === 'UnknownEndpoint' || code === 'ENOTFOUND' ? 'The S3_ENDPOINT address is wrong (unreachable). Copy it from the bucket page in Backblaze again.'
        : 'Check the error above against your storage dashboard.'
      check(false, 'Direct write to the bucket FAILED', `${code}${status ? ` (HTTP ${status})` : ''} — ${err?.message ?? 'no detail'}. ${hint}`)
    }
  } else {
    check(false, 'Skipped the live write test', 'one or more S3_* settings are missing (see above)')
  }

  const title = lines.every(l => l.ok) ? '✓ Video storage is working' : '✗ Video storage has a problem'
  const body = `<!doctype html><meta charset="utf-8"><title>Storage self-check</title>
<style>body{font:16px/1.5 system-ui;max-width:720px;margin:2rem auto;padding:0 1rem;color:#101A35} h1{margin:.2em 0 1em} li{margin:.75em 0;list-style:none;padding-left:2em;text-indent:-2em} .ok{color:#0a7f3f} .bad{color:#c81e1e} code{background:#eef1f6;padding:.1em .4em;border-radius:4px;word-break:break-all}</style>
<h1>${title}</h1>
<ul>${lines.map(l => `<li class="${l.ok ? 'ok' : 'bad'}">${l.ok ? '✓' : '✗'} ${l.label}${l.detail ? ` — <code>${l.detail.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] ?? c)}</code>` : ''}</li>`).join('')}</ul>
<p style="margin-top:2em;color:#64748b;font-size:14px">Signed in as ${session.user.email}. This page is only visible to staff.</p>`
  return new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' } })
}
