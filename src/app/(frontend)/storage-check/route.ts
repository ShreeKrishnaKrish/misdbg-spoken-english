// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import 'server-only'
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { currentStaffUser } from '@/lib/staff-auth'
import { isPlatformAdmin } from '@/lib/access'
import { bucketConsoleUrl, storageUsage } from '@/lib/storage'

// Diagnostic page for admins: tries one small write to the configured storage bucket, from the
// server side (bypassing CORS), and reports plainly what worked or what the storage returned.
// Mounted under /staff/storage-check (visible only to signed-in staff/admin) so a teacher can
// quickly see whether the "video storage is not set up" problem is the keys, the endpoint, the
// bucket name, or something else.
export const dynamic = 'force-dynamic'

type Line = { ok: boolean; label: string; detail?: string }

export async function GET() {
  const session = await currentStaffUser()
  // Shows platform-wide settings (storage, secrets), so only for iYUKNAVA platform admins and the
  // default school's staff (Manas, as before) — never for other schools' teachers.
  if (!session || !(isPlatformAdmin(session.user) || session.school.isDefault)) return new Response('Not allowed', { status: 403, headers: { 'Content-Type': 'text/plain' } })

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

  // Current usage, so the school can see how close it is to the storage plan's limit.
  let usage = ''
  if (lines.every(l => l.ok)) {
    try {
      const u = await storageUsage()
      const gb = u.bytes / 1024 ** 3
      const pct = Math.min(100, Math.round((gb / 10) * 100))
      const bar = `<div style="background:#eef1f6;border-radius:999px;height:14px;overflow:hidden;margin:.5em 0"><div style="width:${pct}%;height:100%;background:${pct > 85 ? '#c81e1e' : pct > 60 ? '#d98324' : '#0a7f3f'}"></div></div>`
      usage = `<h2 style="margin:2em 0 .3em;font-size:1.1em">Storage in use</h2>
<p><b>${u.files.toLocaleString('en-IN')}</b> video file${u.files === 1 ? '' : 's'} · <b>${gb < 0.01 ? '<0.01' : gb.toFixed(2)} GB</b>${u.partial ? ' (counted the first 20,000 files)' : ''} — about <b>${pct}%</b> of a 10&nbsp;GB free plan.</p>${bar}
<p style="color:#64748b;font-size:14px">Accepted recordings are deleted automatically, so this should stay low. Only videos still waiting for review take up space.</p>`
    } catch { usage = '' }
  }
  const console_ = bucketConsoleUrl()
  const bucketLink = console_ ? `<p style="margin-top:1em"><a href="${console_}" target="_blank" rel="noreferrer">Open the storage dashboard →</a> <span style="color:#64748b">(bucket <code>${(process.env.S3_BUCKET ?? '').replace(/[<>&]/g, '')}</code>)</span></p>` : ''

  const title = lines.every(l => l.ok) ? '✓ Video storage is working' : '✗ Video storage has a problem'
  const body = `<!doctype html><meta charset="utf-8"><title>Storage self-check</title>
<style>body{font:16px/1.5 system-ui;max-width:720px;margin:2rem auto;padding:0 1rem;color:#101A35} h1{margin:.2em 0 1em} li{margin:.75em 0;list-style:none;padding-left:2em;text-indent:-2em} .ok{color:#0a7f3f} .bad{color:#c81e1e} code{background:#eef1f6;padding:.1em .4em;border-radius:4px;word-break:break-all}</style>
<h1>${title}</h1>
<ul>${lines.map(l => `<li class="${l.ok ? 'ok' : 'bad'}">${l.ok ? '✓' : '✗'} ${l.label}${l.detail ? ` — <code>${l.detail.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] ?? c)}</code>` : ''}</li>`).join('')}</ul>
${bucketLink}${usage}
<p style="margin-top:2em;color:#64748b;font-size:14px">Signed in as ${session.user.email}. This page is only visible to staff.</p>`
  return new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' } })
}
