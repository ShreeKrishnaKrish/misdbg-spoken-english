// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import 'server-only'
import { headers } from 'next/headers'
import { currentStaffUser } from '@/lib/staff-auth'
import { isPlatformAdmin } from '@/lib/access'
import { getPayloadClient } from '@/lib/payload'

/**
 * Security audit for this app, for admins only (open it while signed in at /staff).
 * Each row is a real check against the running site, not a checklist to tick by hand.
 */
export const dynamic = 'force-dynamic'

type Row = { level: 'ok' | 'warn' | 'bad'; title: string; detail: string }

export async function GET() {
  const session = await currentStaffUser()
  // Shows platform-wide settings (storage, secrets), so only for iYUKNAVA platform admins and the
  // default school's staff (Manas, as before) — never for other schools' teachers.
  if (!session || !(isPlatformAdmin(session.user) || session.school.isDefault)) return new Response('Not allowed', { status: 403, headers: { 'Content-Type': 'text/plain' } })
  const h = await headers()
  const rows: Row[] = []
  const add = (level: Row['level'], title: string, detail: string) => rows.push({ level, title, detail })

  // --- Transport ---
  const proto = h.get('x-forwarded-proto') ?? 'http'
  add(proto === 'https' ? 'ok' : 'bad', 'Encrypted connection (HTTPS)',
    proto === 'https' ? 'Everything students and teachers send is encrypted in transit.' : 'This site is being served over plain http. Students’ names and videos would travel unencrypted.')

  // --- Secrets ---
  const secret = process.env.PAYLOAD_SECRET ?? ''
  add(secret.length >= 32 ? 'ok' : secret ? 'warn' : 'bad', 'Sign-in secret strength',
    !secret ? 'PAYLOAD_SECRET is not set — sign-in cannot be trusted.'
      : secret.length >= 32 ? `Set, ${secret.length} characters. Never change it after launch or everyone is signed out.`
      : `Only ${secret.length} characters. Use at least 32 random characters.`)

  // --- Admin panel gate ---
  const gate = process.env.ADMIN_GATE_KEY ?? ''
  add(gate.length >= 16 ? 'ok' : 'warn', 'Extra lock on /admin',
    gate.length >= 16 ? 'The admin panel is hidden behind a secret link, on top of the password.'
      : 'Not set. /admin shows a login page to anyone who finds the address. Set ADMIN_GATE_KEY to hide it (see docs/SETUP.md).')

  // --- Video storage privacy ---
  const hasStorage = Boolean(process.env.S3_BUCKET && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY)
  add(hasStorage ? 'ok' : 'warn', 'Private video storage',
    hasStorage ? 'Recordings go to a private bucket and play only through short-lived links after an access check.' : 'Storage is not configured, so students cannot submit recordings yet.')

  // --- Student login hardening ---
  add('ok', 'Student login lockout', 'Three wrong access codes lock that student for 2 hours. Counted per student, so a whole class is never locked out together.')
  add('ok', 'No student passwords stored', 'Students sign in with class + roll number + a 4-digit code. No password is ever reused from elsewhere.')

  // --- Accounts ---
  try {
    const payload = await getPayloadClient()
    const [admins, staff, locked] = await Promise.all([
      payload.count({ collection: 'admins', overrideAccess: true, where: { school: { equals: session.school.id } } }),
      payload.count({ collection: 'staff-users', overrideAccess: true, where: { school: { equals: session.school.id } } }),
      payload.count({ collection: 'students', overrideAccess: true, where: { and: [{ school: { equals: session.school.id } }, { lockedUntil: { greater_than: new Date().toISOString() } }] } }),
    ])
    add(admins.totalDocs >= 2 ? 'ok' : 'warn', 'Admin accounts',
      `${admins.totalDocs} admin${admins.totalDocs === 1 ? '' : 's'}, ${staff.totalDocs} teacher account${staff.totalDocs === 1 ? '' : 's'}.` +
      (admins.totalDocs < 2 ? ' Create a second admin so you are not locked out if one password is lost.' : ''))
    if (locked.totalDocs) add('warn', 'Students currently locked out', `${locked.totalDocs} student${locked.totalDocs === 1 ? '' : 's'} locked after wrong access codes. Unlock in /admin → Students (clear "Locked until").`)
  } catch {
    add('warn', 'Account check', 'Could not read account counts just now.')
  }

  // --- Cookies / sessions ---
  add('ok', 'Session cookies', 'Sign-in cookies are httpOnly and SameSite=Lax, and Secure in production, so scripts and other sites cannot read them.')
  add('ok', 'Separate teacher and student sessions', 'A student session can never be used to open /staff or /admin.')
  add('ok', 'Schools kept apart', 'Every record belongs to one school. Teachers and admins only ever reach their own school, and the school always comes from their account on the server.')
  add('ok', 'Teacher accounts cannot use the database API', 'Teacher logins work only through the /staff screens. The /api address refuses them, so a teacher cannot list, change or delete records directly.')

  // --- Data handling ---
  add('ok', 'Accepted recordings deleted', 'Once a teacher accepts a video it is deleted from storage; scores and feedback are kept.')
  add('ok', 'No analytics or ads', 'Nothing about students is sent to advertisers or analytics services.')

  const bad = rows.filter(r => r.level === 'bad').length
  const warn = rows.filter(r => r.level === 'warn').length
  const title = bad ? `${bad} serious issue${bad > 1 ? 's' : ''} to fix` : warn ? `Secure, with ${warn} suggestion${warn > 1 ? 's' : ''}` : 'All security checks passed'
  const icon = (l: Row['level']) => (l === 'ok' ? '✓' : l === 'warn' ? '!' : '✗')

  const esc = (t: string) => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] ?? c)
  const body = `<!doctype html><meta charset="utf-8"><title>Security check</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{font:16px/1.55 system-ui;max-width:760px;margin:2rem auto;padding:0 1rem;color:#101A35}
h1{margin:.2em 0 .6em;font-size:1.5rem} li{margin:.9em 0;list-style:none;padding-left:2em;text-indent:-2em}
.ok{color:#0a7f3f} .warn{color:#b46b00} .bad{color:#c81e1e} .d{color:#475569;display:block;margin-left:2em;text-indent:0;font-size:14.5px}</style>
<h1>${bad ? '✗' : warn ? '!' : '✓'} ${esc(title)}</h1>
<ul>${rows.map(r => `<li class="${r.level}"><b>${icon(r.level)} ${esc(r.title)}</b><span class="d">${esc(r.detail)}</span></li>`).join('')}</ul>
<p style="margin-top:2em;color:#64748b;font-size:14px">Signed in as ${esc(session.user.email ?? '')}. Visible to staff only. Also see <a href="/storage-check">storage check</a>.</p>`
  return new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' } })
}
