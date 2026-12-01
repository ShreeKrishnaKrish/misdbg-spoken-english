// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// ---------------------------------------------------------
// Two-school tests against a RUNNING copy of the app (never the live site):
//   BASE=http://localhost:3100 PHASE=locked|open node --test tests/two-schools.http.test.mjs
// Needs tests/seed-two-schools.ts to have been run first and the app started with
// PLATFORM_ADMIN_EMAILS=ops@iyuknava.test and a fake portal (see tests/README.md).
// =========================================================
import { test } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'crypto'
import fs from 'fs'

const BASE = process.env.BASE || 'http://localhost:3100'
const PHASE = process.env.PHASE || 'locked' // locked: ABC's plan has no Spoken English; open: it does
const ids = JSON.parse(fs.readFileSync('/tmp/se-ids.json', 'utf8'))
const SECRET = process.env.PAYLOAD_SECRET

// Same as src/lib/student-session.ts (Payload derives its secret from PAYLOAD_SECRET).
const paySecret = crypto.createHash('sha256').update(SECRET).digest('hex').slice(0, 32)
const studentCookie = (id) => { const body = `${id}.${Math.floor(Date.now() / 1000) + 3600}`; return `mis-student=${body}.${crypto.createHmac('sha256', paySecret).update(body).digest('base64url')}` }

async function http(method, path, { token, cookie, body } = {}) {
  const h = { 'content-type': 'application/json' }
  if (token) h.authorization = `JWT ${token}`
  if (cookie) h.cookie = cookie
  const r = await fetch(BASE + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' })
  let j = null; try { j = await r.json() } catch {}
  return { status: r.status, body: j, location: r.headers.get('location') }
}
const login = async (col, email, password) => { const r = await http('POST', `/api/${col}/login`, { body: { email, password } }); assert.equal(r.status, 200, `login ${email}: ${JSON.stringify(r.body)}`); return r.body.token }

const T = {}
test('sign in everyone', async () => {
  T.misAdmin = await login('admins', 'owner@mis.test', ids.PW.misAdmin)
  T.abcAdmin = await login('admins', 'admin@abc.test', ids.PW.abcAdmin)
  T.ops = await login('admins', 'ops@iyuknava.test', ids.PW.ops)
  T.misTeacher = await login('staff-users', 'teacher@mis.test', ids.PW.misTeacher)
  T.abcTeacher = await login('staff-users', 'teacher@abc.test', ids.PW.abcTeacher)
})

test('a teacher login token cannot use the database API at all', async () => {
  for (const [m, p] of [['GET', '/api/students'], ['GET', `/api/students/${ids.misStudent}`], ['DELETE', `/api/students/${ids.misStudent}`], ['GET', '/api/assignments'], ['DELETE', `/api/assignments/${ids.misAssignment}`], ['GET', '/api/submissions'], ['GET', '/api/staff-users'], ['POST', '/api/students']]) {
    const r = await http(m, p, { token: T.misTeacher, body: m === 'POST' ? { name: 'X', admissionNumber: '99', branch: 'laxmipur', className: 'Class 6' } : undefined })
    assert.ok([401, 403, 404].includes(r.status), `${m} ${p} gave ${r.status}`)
  }
  // ...and the student is still there
  assert.equal((await http('GET', `/api/students/${ids.misStudent}`, { token: T.misAdmin })).status, 200)
})

test('each school admin sees only their own school', async () => {
  const mis = await http('GET', '/api/students?limit=100', { token: T.misAdmin })
  const abc = await http('GET', '/api/students?limit=100', { token: T.abcAdmin })
  assert.deepEqual(mis.body.docs.map(d => d.name).sort(), ['Aarav Kumar', 'Priya Singh'])
  assert.deepEqual(abc.body.docs.map(d => d.name), ['Riya Das'])
  assert.ok([403, 404].includes((await http('GET', `/api/students/${ids.misStudent}`, { token: T.abcAdmin })).status))
  assert.equal((await http('GET', '/api/assignments', { token: T.abcAdmin })).body.docs.length, 1)
  assert.equal((await http('GET', '/api/submission-videos', { token: T.abcAdmin })).body.docs.length, 1)
  assert.equal((await http('GET', '/api/submissions', { token: T.abcAdmin })).body.docs.length, 0)
  assert.deepEqual((await http('GET', '/api/admins', { token: T.abcAdmin })).body.docs.map(d => d.email), ['admin@abc.test'])
  assert.deepEqual((await http('GET', '/api/staff-users', { token: T.abcAdmin })).body.docs.map(d => d.email), ['teacher@abc.test'])
  // filtering by the other school's id gives nothing
  assert.equal((await http('GET', `/api/students?where[school][equals]=${ids.mis}`, { token: T.abcAdmin })).body.docs.length, 0)
})

test('school_id sent by the browser is ignored', async () => {
  const c = await http('POST', '/api/students', { token: T.abcAdmin, body: { name: 'Planted Kid', admissionNumber: '77', accessCode: '7777', branch: 'b1', className: 'Class 6', school: ids.mis } })
  assert.equal(c.status, 201, JSON.stringify(c.body))
  assert.equal(c.body.doc.school.id ?? c.body.doc.school, ids.abc)
  const u = await http('PATCH', `/api/students/${ids.abcStudent}`, { token: T.abcAdmin, body: { school: ids.mis } })
  assert.equal(u.status, 200)
  assert.equal(u.body.doc.school.id ?? u.body.doc.school, ids.abc)
  assert.equal((await http('GET', '/api/students?limit=100', { token: T.misAdmin })).body.docs.length, 2, 'Manas still has exactly its own 2')
  await http('DELETE', `/api/students/${c.body.doc.id}`, { token: T.abcAdmin })
})

test("a school can't use another school's branches, students or assignments", async () => {
  assert.equal((await http('POST', '/api/students', { token: T.abcAdmin, body: { name: 'Wrong Branch', admissionNumber: '78', branch: 'laxmipur', className: 'Class 6' } })).status, 400)
  const sub = await http('POST', '/api/submissions', { token: T.abcAdmin, body: { student: ids.misStudent, assignment: ids.misAssignment, sentenceId: 'x', version: 1 } })
  assert.ok([400, 403].includes(sub.status), `cross-school submission gave ${sub.status}`)
  const mixed = await http('POST', '/api/assembly-entries', { token: T.misAdmin, body: { student: ids.misStudent, assignment: ids.abcAssignment } })
  assert.ok([400, 403].includes(mixed.status), `mixing schools gave ${mixed.status}`)
  assert.ok([403, 404].includes((await http('DELETE', `/api/students/${ids.misStudent}`, { token: T.abcAdmin })).status))
  assert.equal((await http('GET', `/api/students/${ids.misStudent}`, { token: T.misAdmin })).status, 200)
})

test('only platform admins manage schools; nobody can delete one', async () => {
  assert.deepEqual((await http('GET', '/api/schools', { token: T.abcAdmin })).body.docs.map(d => d.code), ['ABC'])
  assert.equal((await http('POST', '/api/schools', { token: T.abcAdmin, body: { name: 'Mine', code: 'MINE', branches: [{ code: 'b1', label: 'X' }] } })).status, 403)
  assert.equal((await http('PATCH', `/api/schools/${ids.mis}`, { token: T.misAdmin, body: { name: 'Hacked' } })).status, 403)
  assert.equal((await http('GET', '/api/schools', { token: T.ops })).body.docs.length, 2)
  assert.equal((await http('DELETE', `/api/schools/${ids.abc}`, { token: T.ops })).status, 403)
  assert.ok((await http('GET', '/api/students?limit=100', { token: T.ops })).body.docs.length >= 3, 'platform admin sees every school')
})

test('recordings play only for their own school', async () => {
  const play = (video, opts) => http('GET', `/video/${video}`, opts)
  assert.equal((await play(ids.misVideo, { cookie: `mis-staff-session=${T.abcTeacher}` })).status, 403)
  assert.equal((await play(ids.misVideo, { cookie: `payload-token=${T.abcAdmin}` })).status, 403)
  assert.equal((await play(ids.misVideo, { cookie: studentCookie(ids.abcStudent) })).status, 403)
  const ok = await play(ids.misVideo, { cookie: `mis-staff-session=${T.misTeacher}` })
  assert.equal(ok.status, 302); assert.match(ok.location, /students\/laxmipur/)
  assert.equal((await play(ids.misVideo, { cookie: `payload-token=${T.ops}` })).status, 302)
  assert.equal((await play(ids.abcVideo, { cookie: studentCookie(ids.abcStudent) })).status, 302)
})

test('diagnostic pages are for Manas and platform admins only', async () => {
  assert.equal((await http('GET', '/security-check', { cookie: `mis-staff-session=${T.abcTeacher}` })).status, 403)
  assert.equal((await http('GET', '/security-check', { cookie: `mis-staff-session=${T.misTeacher}` })).status, 200)
})

const start = (cookie, assignmentId, sentenceId) => http('POST', '/student-upload/start', { cookie, body: { assignmentId, sentenceId, mimeType: 'video/webm', size: 1000 } })

test('Manas students record exactly as before (no portal link = allowed)', async () => {
  const r = await start(studentCookie(ids.misStudent), ids.misAssignment, ids.misSentence)
  assert.equal(r.status, 200, JSON.stringify(r.body))
  assert.match(r.body.key, /^students\/laxmipur\/class-6\/roll-12-/)
})

test(`ABC (${PHASE}): ${PHASE === 'locked' ? 'paused, nothing new can be recorded' : 'records into its own folder'}`, async () => {
  const r = await start(studentCookie(ids.abcStudent), ids.abcAssignment, ids.abcSentence)
  if (PHASE === 'locked') { assert.equal(r.status, 403); assert.match(r.body.error, /paused/) }
  else { assert.equal(r.status, 200, JSON.stringify(r.body)); assert.match(r.body.key, /^schools\/abc\/students\/b1\/class-6\//) }
})

test("a student can't record for another school's assignment", async () => {
  const r = await start(studentCookie(ids.misStudent), ids.abcAssignment, ids.abcSentence)
  assert.equal(r.status, 403)
  if (PHASE === 'open') { const r2 = await start(studentCookie(ids.abcStudent), ids.misAssignment, ids.misSentence); assert.equal(r2.status, 403); assert.match(r2.body.error, /not open/) }
})
