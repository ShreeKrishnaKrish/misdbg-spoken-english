'use server'
// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// ---------------------------------------------------------
// Server actions for the student app and the /staff dashboard.
// Multi-school: a student's school comes from the web address / school
// link at login and from their own record afterwards; a teacher's school
// comes from their account. Every query is limited to that one school.
// =========================================================

import { randomInt } from 'crypto'
import { cookies, headers } from 'next/headers'
import { aiConfigured, generateSentencesAI } from '@/lib/ai-sentences'
import { pickSentences, type Theme } from '@/lib/sentence-bank'
import { getPayloadClient } from '@/lib/payload'
import { CLASS_OPTIONS } from '@/collections/Students'
import { STUDENT_COOKIE, STUDENT_MAX_AGE, signStudent, verifyStudentToken } from '@/lib/student-session'
import { currentStaffUser, loginStaffUser, logoutStaffUser } from '@/lib/staff-auth'
import type { Where } from 'payload'
import type { Student } from '@/payload-types'
import { branchCode, branchLabel as labelOf, schoolById, schoolForVisitor, type SchoolCtx } from '@/lib/school'
import { messageFor, spokenEnglishAccess } from '@/lib/entitlements'

/** A branch as the school names it, e.g. 'Laxmipur'. */
export type Branch = string
export type SStatus = 'Not Started' | 'Submitted' | 'Accepted' | 'Re-record Requested'
export type AdminStatus = SStatus | 'Replaced'
export type StudentProfile = { id: string; name: string; branch: Branch; className: string; admTail: string }
export type StudentMatch = { id: string; display: string }
export type LookupResult = { ok: true; matches: StudentMatch[]; isNew: boolean }
export type SentenceView = { id: string; text: string; status: SStatus; version: number; feedback?: string; videoUrl?: string; at?: string }
export type AssignmentView = { id: string; title: string; week: string; deadline?: string; closed: boolean; postedAt: string; posted?: string; sentences: SentenceView[] }
type Fail = { ok: false; error: string }

// First-party, httpOnly sign-in cookie. (The old SameSite=None + Partitioned setting was only
// needed inside the Figma preview iframe and is unreliable in some Android WebViews.)
const COOKIE = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' }

const normAdm = (s: string) => s.toUpperCase().replace(/\s+/g, '')
/** Roll numbers: "007" and "7" are the same student. Non-numeric values (old imports) compare as text. */
const normRoll = (s: string) => { const t = normAdm(s); return /^\d+$/.test(t) ? String(Number(t)) : t }
const tail = (adm: string) => adm.slice(-3)
const idOf = (v: unknown) => (v && typeof v === 'object' ? String((v as { id: unknown }).id) : String(v ?? ''))
const GENERIC = "We couldn't find these details. Please check your roll number and access code, or ask your class teacher."
const STATUS: Record<string, SStatus> = { submitted: 'Submitted', accepted: 'Accepted', rerecord: 'Re-record Requested' }
const ADMIN_STATUS: Record<string, AdminStatus> = { ...STATUS, replaced: 'Replaced' }
// Servers (Vercel) run in UTC, so always format times in Indian Standard Time.
const TZ = 'Asia/Kolkata'
const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString('en-IN', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : undefined)
const due = (d?: string | null) => (d ? new Date(d).toLocaleDateString('en-IN', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' }) : undefined)
const videoUrl = (v: unknown) => { const id = idOf(v); return id ? `/video/${id}` : undefined }
const profileOf = (s: Pick<Student, 'id' | 'name' | 'branch' | 'className' | 'admissionNumber'>, school: SchoolCtx | null): StudentProfile => ({ id: String(s.id), name: s.name, branch: labelOf(school, s.branch), className: s.className, admTail: tail(s.admissionNumber) })

// Per-student login lockout: 3 wrong access codes, then 2 hours locked. Counted against the
// student record rather than the network address, because a whole class shares one school
// Wi-Fi address — a network-wide limit would lock out every child after a few typos.
const MAX_LOGIN_ATTEMPTS = 3
const LOCK_MS = 2 * 60 * 60_000
const lockMessage = (until: string) => {
  const mins = Math.max(1, Math.ceil((new Date(until).getTime() - Date.now()) / 60_000))
  const h = Math.floor(mins / 60), m = mins % 60
  return `Too many wrong access codes. Please try again in ${h ? `${h} hour${h > 1 ? 's' : ''}${m ? ` ${m} minutes` : ''}` : `${m} minutes`}, or ask your class teacher to unlock your account.`
}
const lockedNow = (d: { lockedUntil?: string | null }) => Boolean(d.lockedUntil && new Date(d.lockedUntil).getTime() > Date.now())

// A coarse per-network guard on top, so an automated script cannot try many different
// roll numbers quickly. Set high enough that a whole class logging in together is fine.
const attempts = new Map<string, { n: number; t: number }>()
async function limited() {
  const key = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const now = Date.now()
  const a = attempts.get(key)
  if (!a || now - a.t > 10 * 60_000) { attempts.set(key, { n: 1, t: now }); return false }
  a.n += 1
  return a.n > 120
}

/* ---------------------------- Student login ---------------------------- */

// First name plus initials, e.g. "Karn K. Y." — enough for a child to recognise, without exposing full names.
const maskName = (n: string) => { const [first, ...rest] = n.trim().split(/\s+/); return [first.charAt(0).toUpperCase() + first.slice(1).toLowerCase(), ...rest.map(w => w.charAt(0).toUpperCase() + '.')].join(' ') }

/* Logic-based login: school + class + roll number. A roll number is 1–3 digits (1–999).
   The first time a roll number is used in a class, the student types their name and is
   registered automatically — no student list has to be uploaded. */
const ROLL_RE = /^\d{1,3}$/
const NAME_RE = /^[A-Za-z][A-Za-z .'-]{1,59}$/
const cleanName = (n: string) => n.trim().replace(/\s+/g, ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')

// 4-digit access code: generated by the server (never chosen by the student), so a classmate
// who only knows a roll number cannot log in or view that student's videos.
const genAccessCode = () => String(randomInt(0, 10000)).padStart(4, '0')
// Accept the code with or without a leading zero a child might drop when typing, e.g. "83" -> "0083".
const normCode = (s: unknown) => (typeof s === 'string' ? s.replace(/\D/g, '').slice(-4).padStart(4, '0') : '')
const BAD_CODE = 'Please enter the 4-digit access code you were given.'
/** Creates a student with a freshly generated, DB-unique access code; retries on the rare clash. */
async function createStudentWithCode(
  payload: Awaited<ReturnType<typeof getPayloadClient>>,
  data: { name: string; admissionNumber: string; branch: string; className: string; active: boolean; school: string },
  opts: { overrideAccess: true } | { overrideAccess: false; user: NonNullable<Awaited<ReturnType<typeof staffUser>>>['user'] } = { overrideAccess: true },
) {
  let lastErr: unknown
  for (let i = 0; i < 6; i++) {
    const accessCode = genAccessCode()
    try {
      const st = await payload.create({ collection: 'students', data: { ...data, accessCode } as Student, ...opts })
      return { student: st, accessCode }
    } catch (e) { lastErr = e }
  }
  throw lastErr
}

function parse(input: { branch: string; className: string; admissionNumber: string }, school: SchoolCtx) {
  const raw = typeof input?.admissionNumber === 'string' ? input.admissionNumber.trim() : ''
  const branch = branchCode(school, input?.branch)
  const className = CLASS_OPTIONS.find(c => c === input?.className)
  if (!branch || !className || !ROLL_RE.test(raw) || Number(raw) < 1) return null
  return { adm: String(Number(raw)), branch, className, school: school.id }
}
const BAD_INPUT = 'Please choose your school and class, then type your roll number (numbers only, e.g. 12).'

async function matches(q: { adm: string; branch: string; className: string; school: string }) {
  const payload = await getPayloadClient()
  // Anonymous login lookup: access is bypassed only for this narrow, server-side match.
  const { docs } = await payload.find({
    collection: 'students', overrideAccess: true, depth: 0, pagination: false,
    where: { and: [{ school: { equals: q.school } }, { branch: { equals: q.branch } }, { className: { equals: q.className } }] },
    select: { name: true, admissionNumber: true, active: true, branch: true, className: true, accessCode: true, failedLogins: true, lockedUntil: true },
  })
  return docs.filter(d => normRoll(d.admissionNumber) === q.adm)
}

/** The school a visitor is logging in to, or a friendly error if it can't be used right now. */
async function loginSchool(): Promise<{ school: SchoolCtx } | Fail> {
  const school = await schoolForVisitor()
  if (!school || !school.active) return { ok: false, error: 'This school is not available. Please check the link from your school.' }
  const access = await spokenEnglishAccess(school)
  if (!access.allowed) return { ok: false, error: messageFor(access, 'student') }
  return { school }
}

export type SchoolInfo = { name: string; code: string; branches: Branch[]; paused?: string }
/** What the student login screen needs: the school's name and branches (never its id or settings). */
export async function schoolInfo(): Promise<SchoolInfo | null> {
  const signedIn = await currentStudent()
  const school = signedIn ? signedIn.school : await schoolForVisitor()
  if (!school) return null
  const access = await spokenEnglishAccess(school)
  return { name: school.name, code: school.code, branches: school.branches.map(b => b.label), paused: access.allowed ? undefined : messageFor(access, 'student') }
}

export async function lookupStudent(input: { branch: string; className: string; admissionNumber: string }): Promise<LookupResult | Fail> {
  const ls = await loginSchool()
  if ('ok' in ls) return ls
  const q = parse(input, ls.school)
  if (!q) return { ok: false, error: BAD_INPUT }
  if (await limited()) return { ok: false, error: 'Too many attempts. Please wait 10 minutes or ask your class teacher.' }
  const found = await matches(q)
  // New roll number in this class: the app will ask for the student's name.
  if (!found.length) return { ok: true, matches: [], isNew: true }
  const active = found.filter(d => d.active !== false)
  if (!active.length) return { ok: false, error: 'This account is turned off. Please contact the school office.' }
  const locked = active.find(lockedNow)
  if (locked && active.length === 1) return { ok: false, error: lockMessage(locked.lockedUntil!) }
  return { ok: true, matches: active.map(d => ({ id: String(d.id), display: maskName(d.name) })), isNew: false }
}

/** First login for a roll number: create the student with a new access code, sign them in, and
 *  return that code once so the app can show it to the student. */
export async function registerStudent(input: { branch: string; className: string; admissionNumber: string; name: string }): Promise<{ ok: true; student: StudentProfile; accessCode: string } | Fail> {
  const ls = await loginSchool()
  if ('ok' in ls) return ls
  const q = parse(input, ls.school)
  if (!q) return { ok: false, error: BAD_INPUT }
  const name = typeof input?.name === 'string' ? cleanName(input.name) : ''
  if (!NAME_RE.test(name) || name.replace(/[^A-Za-z]/g, '').length < 2) return { ok: false, error: 'Please type your full name in English letters, e.g. Priya Kumari.' }
  if (await limited()) return { ok: false, error: 'Too many attempts. Please wait 10 minutes or ask your class teacher.' }
  // Someone may have registered this roll number a moment ago: never create a second one.
  if ((await matches(q)).length) return { ok: false, error: 'This roll number is already registered in your class. Tap Continue again to find your name, or ask your class teacher.' }
  const payload = await getPayloadClient()
  const { student: st, accessCode } = await createStudentWithCode(payload, { name, admissionNumber: q.adm, branch: q.branch as Student['branch'], className: q.className, active: true, school: ls.school.id })
  ;(await cookies()).set(STUDENT_COOKIE, signStudent(String(st.id), payload.secret), { ...COOKIE, maxAge: STUDENT_MAX_AGE })
  return { ok: true, student: profileOf(st, ls.school), accessCode }
}

/** Returning login: the roll number alone only narrows it down — the access code proves it's really them. */
export async function confirmStudent(input: { branch: string; className: string; admissionNumber: string; id: string; accessCode: string }): Promise<{ ok: true; student: StudentProfile } | Fail> {
  const ls = await loginSchool()
  if ('ok' in ls) return ls
  const q = parse(input, ls.school)
  if (!q || typeof input?.id !== 'string') return { ok: false, error: GENERIC }
  if (await limited()) return { ok: false, error: 'Too many attempts. Please wait 10 minutes or ask your class teacher.' }
  const code = normCode(input?.accessCode)
  if (!/^\d{4}$/.test(code)) return { ok: false, error: BAD_CODE }
  const match = (await matches(q)).find(d => String(d.id) === input.id)
  if (!match) return { ok: false, error: GENERIC }
  if (match.active === false) return { ok: false, error: 'This account is turned off. Please contact the school office.' }
  if (lockedNow(match)) return { ok: false, error: lockMessage(match.lockedUntil!) }
  // A record created before access codes existed may have none — only an admin can fix that.
  if (!match.accessCode) return { ok: false, error: 'No access code is set for this account yet. Please ask your class teacher to add one in the school office.' }

  const payload = await getPayloadClient()
  if (match.accessCode !== code) {
    const n = (match.failedLogins ?? 0) + 1
    const lock = n >= MAX_LOGIN_ATTEMPTS
    await payload.update({ collection: 'students', id: match.id, overrideAccess: true, data: { failedLogins: lock ? 0 : n, lockedUntil: lock ? new Date(Date.now() + LOCK_MS).toISOString() : null } })
    if (lock) return { ok: false, error: lockMessage(new Date(Date.now() + LOCK_MS).toISOString()) }
    const left = MAX_LOGIN_ATTEMPTS - n
    return { ok: false, error: `That access code is not correct. ${left} ${left === 1 ? 'try' : 'tries'} left before your account locks for 2 hours.` }
  }
  // Correct code: clear any failed-attempt history.
  if (match.failedLogins || match.lockedUntil) await payload.update({ collection: 'students', id: match.id, overrideAccess: true, data: { failedLogins: 0, lockedUntil: null } })
  ;(await cookies()).set(STUDENT_COOKIE, signStudent(String(match.id), payload.secret), { ...COOKIE, maxAge: STUDENT_MAX_AGE })
  return { ok: true, student: profileOf(match as Student, ls.school) }
}

async function currentStudent() {
  const payload = await getPayloadClient()
  const sid = verifyStudentToken((await cookies()).get(STUDENT_COOKIE)?.value, payload.secret)
  if (!sid) return null
  const st = await payload.findByID({ collection: 'students', id: sid, overrideAccess: true, depth: 0, disableErrors: true })
  if (!st || st.active === false) return null
  const school = await schoolById(st.school)
  if (!school || !school.active) return null
  return { payload, student: st, school }
}

export async function studentMe(): Promise<StudentProfile | null> {
  const s = await currentStudent()
  return s ? profileOf(s.student, s.school) : null
}

export async function studentLogout() {
  ;(await cookies()).set(STUDENT_COOKIE, '', { ...COOKIE, maxAge: 0 })
}

/** Published assignments for the signed-in student's branch and class, with their latest submission per sentence. */
export async function studentDashboard(): Promise<{ ok: true; assignments: AssignmentView[] } | Fail> {
  const s = await currentStudent()
  if (!s) return { ok: false, error: 'Your session has ended. Please log in again.' }
  const { payload, student, school } = s
  const access = await spokenEnglishAccess(school)
  if (!access.allowed) return { ok: false, error: messageFor(access, 'student') }
  const { docs: assignments } = await payload.find({
    collection: 'assignments', overrideAccess: true, depth: 0, pagination: false, sort: '-createdAt',
    where: { and: [{ school: { equals: school.id } }, { status: { in: ['published', 'closed'] } }, { branches: { in: [student.branch] } }, { classes: { in: [student.className] } }] },
  })
  const { docs: subs } = await payload.find({
    collection: 'submissions', overrideAccess: true, depth: 0, pagination: false, sort: '-version',
    where: { student: { equals: student.id } },
    select: { assignment: true, sentenceId: true, version: true, status: true, feedback: true, video: true, submittedAt: true },
  })
  const latest = new Map<string, (typeof subs)[number]>()
  for (const sub of subs) { const k = `${idOf(sub.assignment)}:${sub.sentenceId}`; if (!latest.has(k)) latest.set(k, sub) }
  return {
    ok: true,
    assignments: assignments.map(a => ({
      id: String(a.id), title: a.title, week: a.weekLabel || 'This week', deadline: due(a.deadline), closed: a.status === 'closed', postedAt: a.publishedAt ?? a.createdAt, posted: fmt(a.publishedAt ?? a.createdAt),
      sentences: (a.sentences ?? []).map((x, i) => {
        const sub = latest.get(`${a.id}:${x.id}`)
        return { id: String(x.id ?? i), text: x.text, status: sub ? STATUS[sub.status] ?? 'Submitted' : 'Not Started', version: sub?.version ?? 0, feedback: sub?.feedback ?? undefined, videoUrl: sub ? videoUrl(sub.video) : undefined, at: fmt(sub?.submittedAt) }
      }),
    })),
  }
}

/* ------------------------------ Staff ------------------------------ */

async function staffUser() {
  return currentStaffUser()
}
type StaffCtx = NonNullable<Awaited<ReturnType<typeof staffUser>>>
const EXPIRED: Fail = { ok: false, error: 'Your session has expired. Please sign in again.' }

/** Limits a query to the teacher's own school, on top of each collection's own access rules. */
const mine = (s: StaffCtx, where?: Where): Where => (where ? { and: [{ school: { equals: s.school.id } }, where] } : { school: { equals: s.school.id } })

/** One record by id, only if it belongs to the teacher's school. */
async function ownDoc<C extends 'assignments' | 'submissions'>(s: StaffCtx, collection: C, id: unknown) {
  if (typeof id !== 'string' || !id || id.length > 100) return null
  const { docs } = await s.payload.find({ collection, overrideAccess: false, user: s.user, depth: 0, limit: 1, where: mine(s, { id: { equals: id } }) })
  return docs[0] ?? null
}

/**
 * For anything that changes data: signed in, and Spoken English is in the school's plan.
 * When it isn't, teachers can still look at everything (read-only) but can't change it.
 */
async function staffWriter(): Promise<StaffCtx | Fail> {
  const s = await staffUser()
  if (!s) return EXPIRED
  const access = await spokenEnglishAccess(s.school)
  if (!access.allowed) return { ok: false, error: messageFor(access, 'staff') }
  return s
}
const isFail = (x: unknown): x is Fail => Boolean(x && typeof x === 'object' && (x as Fail).ok === false)

export type StaffSessionInfo = { email: string; school: { name: string; code: string; branches: Branch[] }; locked?: string }
export async function staffSession(): Promise<StaffSessionInfo | null> {
  const s = await staffUser()
  if (!s) return null
  const access = await spokenEnglishAccess(s.school)
  return { email: String(s.user.email), school: { name: s.school.name, code: s.school.code, branches: s.school.branches.map(b => b.label) }, locked: access.allowed ? undefined : messageFor(access, 'staff') }
}

export async function staffLogin(email: string, password: string): Promise<{ ok: true; email: string } | Fail> {
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) return { ok: false, error: 'Enter your email and password.' }
  try {
    const user = await loginStaffUser(email.trim().slice(0, 200), password.slice(0, 200))
    if (!user) return { ok: false, error: 'Incorrect email or password.' }
    return { ok: true, email: String(user.email ?? email) }
  } catch {
    return { ok: false, error: 'Incorrect email or password.' }
  }
}

export async function staffLogout() {
  await logoutStaffUser()
}

export type Overview = { students: number; published: number; videos: number; awaiting: number; accepted: number; rerecord: number }
export async function staffOverview(): Promise<{ ok: true; data: Overview } | Fail> {
  const s = await staffUser()
  if (!s) return EXPIRED
  const c = (collection: 'students' | 'assignments' | 'submissions', where?: Where) => s.payload.count({ collection, overrideAccess: false, user: s.user, where: mine(s, where) }).then(r => r.totalDocs)
  const [students, published, videos, awaiting, accepted, rerecord] = await Promise.all([
    c('students', { active: { not_equals: false } }), c('assignments', { status: { equals: 'published' } }), c('submissions'),
    c('submissions', { status: { equals: 'submitted' } }), c('submissions', { status: { equals: 'accepted' } }), c('submissions', { status: { equals: 'rerecord' } }),
  ])
  return { ok: true, data: { students, published, videos, awaiting, accepted, rerecord } }
}

export type AdminAssignment = { id: string; title: string; week: string; deadline?: string; deadlineISO?: string; status: 'draft' | 'published' | 'closed'; branches: Branch[]; classes: string[]; sentences: string[] }
export async function listAssignments(): Promise<{ ok: true; items: AdminAssignment[] } | Fail> {
  const s = await staffUser()
  if (!s) return EXPIRED
  const { docs } = await s.payload.find({ collection: 'assignments', overrideAccess: false, user: s.user, depth: 0, pagination: false, sort: '-createdAt', where: mine(s) })
  return { ok: true, items: docs.map(a => ({ id: String(a.id), title: a.title, week: a.weekLabel || '', deadline: due(a.deadline), deadlineISO: a.deadline ?? undefined, status: a.status, branches: (a.branches ?? []).map(b => labelOf(s.school, b)), classes: a.classes ?? [], sentences: (a.sentences ?? []).map(x => x.text) })) }
}

export async function saveAssignment(input: { title: string; week: string; deadline: string; branches: string[]; classes: string[]; sentences: string[]; publish: boolean }): Promise<{ ok: true } | Fail> {
  const s = await staffWriter()
  if (isFail(s)) return s
  const title = String(input?.title ?? '').trim().slice(0, 140)
  const sentences = (Array.isArray(input?.sentences) ? input.sentences : []).map(x => String(x).trim().slice(0, 300)).filter(Boolean)
  const branches = (Array.isArray(input?.branches) ? input.branches : []).map(b => branchCode(s.school, b)).filter((b): b is string => Boolean(b)) as Student['branch'][]
  const classes = (Array.isArray(input?.classes) ? input.classes : []).filter(c => (CLASS_OPTIONS as readonly string[]).includes(c)) as Student['className'][]
  if (!title) return { ok: false, error: 'Add a title.' }
  if (!branches.length || !classes.length) return { ok: false, error: 'Choose at least one branch and one class.' }
  if (!sentences.length) return { ok: false, error: 'Add at least one sentence.' }
  const deadline = input?.deadline && !Number.isNaN(Date.parse(input.deadline)) ? new Date(`${input.deadline.slice(0, 10)}T23:59:00+05:30`).toISOString() : undefined
  await s.payload.create({ collection: 'assignments', overrideAccess: false, user: s.user, data: { school: s.school.id, title, weekLabel: String(input?.week ?? '').trim().slice(0, 40) || undefined, branches, classes, deadline, status: input?.publish ? 'published' : 'draft', sentences: sentences.map(text => ({ text })) } })
  return { ok: true }
}

export async function setAssignmentStatus(id: string, status: 'draft' | 'published' | 'closed'): Promise<{ ok: true } | Fail> {
  const s = await staffWriter()
  if (isFail(s)) return s
  if (!['draft', 'published', 'closed'].includes(status)) return { ok: false, error: 'Unknown status.' }
  if (!(await ownDoc(s, 'assignments', id))) return { ok: false, error: 'Assignment not found.' }
  await s.payload.update({ collection: 'assignments', id, overrideAccess: false, user: s.user, data: { status } })
  return { ok: true }
}

/** Deletes an assignment only when no student has submitted a video for it; otherwise it should be closed. */
export async function deleteAssignment(id: string): Promise<{ ok: true } | Fail> {
  const s = await staffWriter()
  if (isFail(s)) return s
  if (!(await ownDoc(s, 'assignments', id))) return { ok: false, error: 'Assignment not found.' }
  const { totalDocs } = await s.payload.count({ collection: 'submissions', overrideAccess: false, user: s.user, where: mine(s, { assignment: { equals: id } }) })
  if (totalDocs > 0) return { ok: false, error: 'Students have already submitted videos for this assignment. Close it instead so their work is kept.' }
  await s.payload.delete({ collection: 'assembly-entries', overrideAccess: false, user: s.user, where: mine(s, { assignment: { equals: id } }) })
  await s.payload.delete({ collection: 'assignments', id, overrideAccess: false, user: s.user })
  return { ok: true }
}

export type ReportRow = { id: string; name: string; admTail: string; got: number; acc: number; n: number; score: number; rank: number; missing: string[]; assembly: boolean }
/**
 * Ranking: 10 points per sentence with a current video, +5 if the teacher accepted it.
 * Students with equal scores share a rank (1, 2, 2, 4 …).
 */
export async function classReport(branch: string, className: string, assignmentId?: string): Promise<{ ok: true; assignments: { id: string; title: string }[]; assignmentId?: string; rows: ReportRow[] } | Fail> {
  const s = await staffUser()
  if (!s) return EXPIRED
  const b = branchCode(s.school, branch)
  const c = CLASS_OPTIONS.find(x => x === className)
  if (!b || !c) return { ok: false, error: 'Choose a branch and class.' }
  const opts = { overrideAccess: false as const, user: s.user, depth: 0, pagination: false as const }
  const { docs: asg } = await s.payload.find({ collection: 'assignments', ...opts, sort: '-createdAt', where: mine(s, { and: [{ status: { in: ['published', 'closed'] } }, { branches: { in: [b] } }, { classes: { in: [c] } }] }) })
  const a = asg.find(x => String(x.id) === assignmentId) ?? asg[0]
  const { docs: students } = await s.payload.find({ collection: 'students', ...opts, sort: 'name', where: mine(s, { and: [{ branch: { equals: b } }, { className: { equals: c } }, { active: { not_equals: false } }] }), select: { name: true, admissionNumber: true } })
  if (!a) return { ok: true, assignments: [], rows: students.map(st => ({ id: String(st.id), name: st.name, admTail: tail(st.admissionNumber), got: 0, acc: 0, n: 0, score: 0, rank: 1, missing: [], assembly: false })) }
  const ids = students.map(st => st.id)
  if (!ids.length) return { ok: true, assignments: asg.map(x => ({ id: String(x.id), title: x.title })), assignmentId: String(a.id), rows: [] }
  const [{ docs: subs }, { docs: asm }] = await Promise.all([
    s.payload.find({ collection: 'submissions', ...opts, sort: '-version', where: mine(s, { and: [{ assignment: { equals: a.id } }, { student: { in: ids } }] }), select: { student: true, sentenceId: true, status: true, version: true } }),
    s.payload.find({ collection: 'assembly-entries', ...opts, where: mine(s, { assignment: { equals: a.id } }), select: { student: true } }),
  ])
  const latest = new Map<string, string>()
  for (const sub of subs) { const k = `${idOf(sub.student)}:${sub.sentenceId}`; if (!latest.has(k)) latest.set(k, sub.status) }
  const onList = new Set(asm.map(e => idOf(e.student)))
  const sentences = a.sentences ?? []
  const rows = students.map(st => {
    let got = 0, acc = 0
    const missing: string[] = []
    for (const x of sentences) { const status = latest.get(`${st.id}:${x.id}`); if (status) { got++; if (status === 'accepted') acc++ } else missing.push(x.text) }
    return { id: String(st.id), name: st.name, admTail: tail(st.admissionNumber), got, acc, n: sentences.length, score: got * 10 + acc * 5, rank: 0, missing, assembly: onList.has(String(st.id)) }
  }).sort((x, y) => y.score - x.score || x.name.localeCompare(y.name))
  rows.forEach((r, i) => { r.rank = i > 0 && rows[i - 1].score === r.score ? rows[i - 1].rank : i + 1 })
  return { ok: true, assignments: asg.map(x => ({ id: String(x.id), title: x.title })), assignmentId: String(a.id), rows }
}

export async function setAssembly(studentIds: string[], assignmentId: string, on: boolean): Promise<{ ok: true } | Fail> {
  const s = await staffWriter()
  if (isFail(s)) return s
  const opts = { overrideAccess: false as const, user: s.user }
  const ids = (Array.isArray(studentIds) ? studentIds : []).map(String).slice(0, 200)
  if (!ids.length || typeof assignmentId !== 'string') return { ok: false, error: 'Nothing selected.' }
  const where: Where = mine(s, { and: [{ assignment: { equals: assignmentId } }, { student: { in: ids } }] })
  if (!on) { await s.payload.delete({ collection: 'assembly-entries', ...opts, where }); return { ok: true } }
  const a = await ownDoc(s, 'assignments', assignmentId)
  if (!a) return { ok: false, error: 'Assignment not found.' }
  const { docs: existing } = await s.payload.find({ collection: 'assembly-entries', ...opts, depth: 0, pagination: false, where, select: { student: true } })
  const have = new Set(existing.map(e => idOf(e.student)))
  const { docs: subs } = await s.payload.find({ collection: 'submissions', ...opts, depth: 0, pagination: false, where, select: { student: true, sentenceId: true } })
  for (const id of ids.filter(i => !have.has(i))) {
    const done = new Set(subs.filter(x => idOf(x.student) === id).map(x => x.sentenceId))
    const missing = (a.sentences ?? []).filter(x => !done.has(String(x.id))).map(x => x.text)
    await s.payload.create({ collection: 'assembly-entries', ...opts, data: { student: id, assignment: assignmentId, sentences: missing.join('\n') } })
  }
  return { ok: true }
}

export type ReviewItem = { id: string; studentName: string; admTail: string; branch: Branch; className: string; assignment: string; sentence: string; version: number; status: AdminStatus; feedback?: string; videoUrl?: string; at?: string; reviewedAt?: string; reviewer?: string }
export async function reviewList(filter: 'submitted' | 'all'): Promise<{ ok: true; items: ReviewItem[] } | Fail> {
  const s = await staffUser()
  if (!s) return EXPIRED
  const { docs } = await s.payload.find({
    collection: 'submissions', overrideAccess: false, user: s.user, depth: 1, limit: 100, sort: filter === 'submitted' ? 'submittedAt' : '-submittedAt',
    where: mine(s, filter === 'submitted' ? { status: { equals: 'submitted' } } : undefined),
    populate: { students: { name: true, admissionNumber: true, branch: true, className: true }, assignments: { title: true }, 'submission-videos': { key: true }, admins: { email: true }, 'staff-users': { email: true } },
  })
  return {
    ok: true,
    items: docs.map(d => {
      const st = typeof d.student === 'object' ? d.student : null
      return {
        id: String(d.id), studentName: st?.name ?? 'Student', admTail: st ? tail(st.admissionNumber) : '', branch: labelOf(s.school, st?.branch ?? ''), className: st?.className ?? '',
        assignment: typeof d.assignment === 'object' ? d.assignment.title : '', sentence: d.sentenceText ?? '', version: d.version, status: ADMIN_STATUS[d.status] ?? 'Submitted',
        feedback: d.feedback ?? undefined, videoUrl: videoUrl(d.video), at: fmt(d.submittedAt), reviewedAt: fmt(d.reviewedAt),
        reviewer: d.reviewedByStaff && typeof d.reviewedByStaff === 'object' ? String(d.reviewedByStaff.email) : d.reviewedBy && typeof d.reviewedBy === 'object' ? String(d.reviewedBy.email) : undefined,
      }
    }),
  }
}

export async function reviewSubmission(id: string, decision: 'accepted' | 'rerecord', feedback: string): Promise<{ ok: true } | Fail> {
  const s = await staffWriter()
  if (isFail(s)) return s
  const fb = String(feedback ?? '').trim().slice(0, 1000)
  if (decision !== 'accepted' && decision !== 'rerecord') return { ok: false, error: 'Unknown decision.' }
  if (decision === 'rerecord' && !fb) return { ok: false, error: 'Please write feedback so the student knows what to improve.' }
  if (typeof id !== 'string' || !id) return { ok: false, error: 'Video not found.' }
  const sub = await ownDoc(s, 'submissions', id)
  if (!sub) return { ok: false, error: 'Video not found.' }
  if (sub.status === 'replaced') return { ok: false, error: 'The student has recorded a newer version. Please review that one instead.' }
  const reviewer = s.user.collection === 'admins' ? { reviewedBy: s.user.id } : { reviewedByStaff: s.user.id }
  await s.payload.update({ collection: 'submissions', id, overrideAccess: false, user: s.user, data: { status: decision, feedback: fb || undefined, ...reviewer, reviewedAt: new Date().toISOString() } })

  // Accepting means the teacher is finished with the recording, so the video file is deleted to
  // keep inside the storage plan — a whole school's weekly videos would otherwise fill it in days.
  // The submission itself stays: the student's progress, score, version history and the teacher's
  // feedback are all kept. Only the playable file goes.
  if (decision === 'accepted' && sub.video) {
    const videoId = typeof sub.video === 'object' ? String(sub.video.id) : String(sub.video)
    try {
      // Unlink first: the submission keeps its record, then the file record (and the stored file,
      // via the SubmissionVideos afterDelete hook) can be removed.
      await s.payload.update({ collection: 'submissions', id, overrideAccess: true, data: { video: null } })
      await s.payload.delete({ collection: 'submission-videos', id: videoId, overrideAccess: true })
    } catch (e) {
      s.payload.logger.error({ err: e, msg: 'Could not delete accepted video' })
    }
  }
  return { ok: true }
}

/* ------------------------- Student roster import ------------------------- */

export type NewStudentCode = { name: string; admissionNumber: string; branch: string; className: string; accessCode: string }
export type ImportResult = { created: number; updated: number; unchanged: number; errors: string[]; codes: NewStudentCode[] }
const ROMAN: Record<string, string> = { I: '1', II: '2', III: '3', IV: '4', V: '5', VI: '6', VII: '7', VIII: '8', IX: '9', X: '10' }

/** Minimal CSV parser: commas, quoted fields with "" escapes, CRLF or LF line endings. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = '', q = false
  const t = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]
    if (q) {
      if (ch === '"' && t[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') q = false
      else cell += ch
    } else if (ch === '"') q = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter(r => r.some(c => c.trim()))
}

function toClass(v: string): Student['className'] | undefined {
  const raw = v.trim().replace(/^(class|std\.?|grade)\s*/i, '').toUpperCase()
  const n = ROMAN[raw] ?? raw
  if (/^\d{1,2}$/.test(n)) return CLASS_OPTIONS.find(c => c === `Class ${Number(n)}`)
  return CLASS_OPTIONS.find(c => c.toUpperCase() === n)
}

// A whole school's worth of rows can take longer to write than one request should run for, and a
// slow connection can drop mid-upload. So the admin's browser calls importStudents repeatedly,
// a small CHUNK of rows at a time, until done — already-created students are detected and
// skipped, so re-sending the same file (or the browser's own retry) never creates duplicates
// and never loses progress already saved.
const IMPORT_CHUNK = 40

/**
 * The branch named in an import row, for this school: its name or code exactly, or — as
 * before for "Laxmipur Branch" style values — the one branch whose name starts the same way.
 */
function importBranch(school: SchoolCtx, raw: string): string | null {
  const v = raw.trim().toLowerCase()
  if (!v) return null
  const exact = school.branches.find(b => b.label.toLowerCase() === v || b.code === v)
  if (exact) return exact.code
  const head = v.slice(0, 3)
  const near = school.branches.filter(b => b.label.toLowerCase().startsWith(head) || v.startsWith(b.label.toLowerCase()))
  return near.length === 1 ? near[0].code : null
}
export type ImportChunk = { result: ImportResult; done: boolean; nextOffset: number; totalRows: number }

/**
 * Optional: adds or updates students from a CSV with the columns Name, Roll Number, Branch, Class
 * (header names are flexible, extra columns are ignored). A student already on the roster
 * (same branch + roll number + name) is updated — e.g. after promotion — instead of duplicated.
 * offset: how many data rows (after the header) to skip — the caller passes back nextOffset from
 * the previous call until done is true.
 */
export async function importStudents(csv: string, offset = 0): Promise<{ ok: true } & ImportChunk | Fail> {
  const s = await staffWriter()
  if (isFail(s)) return s
  if (typeof csv !== 'string' || !csv.trim()) return { ok: false, error: 'The file is empty.' }
  if (csv.length > 2_000_000) return { ok: false, error: 'The file is too large. Split it into smaller files.' }
  const rows = parseCsv(csv)
  if (rows.length < 2) return { ok: false, error: 'Add a header row and at least one student.' }
  const head = rows[0].map(h => h.trim().toLowerCase().replace(/[^a-z]/g, ''))
  const col = (...names: string[]) => head.findIndex(h => names.includes(h))
  const iName = col('name', 'studentname', 'fullname')
  const iAdm = col('rollnumber', 'rollno', 'roll', 'admissionnumber', 'admissionno', 'admno', 'admission', 'admnumber', 'srno', 'studentid')
  const iBranch = col('branch', 'school', 'campus')
  const iClass = col('class', 'classname', 'std', 'standard', 'grade')
  const iActive = col('active', 'status')
  if ([iName, iAdm, iBranch, iClass].some(i => i < 0)) return { ok: false, error: 'Columns needed: Name, Roll Number, Branch, Class.' }
  const body = rows.slice(1)
  if (body.length > 3000) return { ok: false, error: 'Please import at most 3000 students at a time.' }
  const safeOffset = Number.isInteger(offset) && offset >= 0 && offset <= body.length ? offset : 0

  const { docs: existing } = await s.payload.find({ collection: 'students', overrideAccess: false, user: s.user, depth: 0, pagination: false, where: mine(s), select: { name: true, admissionNumber: true, branch: true, className: true, active: true } })
  const keyOf = (b: string, adm: string, name: string) => `${b}|${normRoll(adm)}|${name.trim().toLowerCase().replace(/\s+/g, ' ')}`
  const byKey = new Map(existing.map(d => [keyOf(d.branch, d.admissionNumber, d.name), d]))
  const result: ImportResult = { created: 0, updated: 0, unchanged: 0, errors: [], codes: [] }
  const opts = { overrideAccess: false as const, user: s.user }
  const jobs: (() => Promise<unknown>)[] = []
  const slice = body.slice(safeOffset, safeOffset + IMPORT_CHUNK)

  slice.forEach((r, n) => {
    const line = safeOffset + n + 2
    const name = (r[iName] ?? '').trim().replace(/\s+/g, ' ').slice(0, 120)
    const adm = (r[iAdm] ?? '').trim().slice(0, 40)
    const bRaw = (r[iBranch] ?? '').trim().toLowerCase()
    const branch = importBranch(s.school, bRaw)
    const className = toClass(r[iClass] ?? '')
    const activeRaw = iActive >= 0 ? (r[iActive] ?? '').trim().toLowerCase() : ''
    const active = !['no', 'false', '0', 'inactive', 'left', 'n'].includes(activeRaw)
    if (!name || !adm || !branch || !className) { if (result.errors.length < 50) result.errors.push(`Row ${line}: ${!name ? 'name' : !adm ? 'roll number' : !branch ? `branch (use ${s.school.branches.map(x => x.label).join(' or ')})` : 'class'} missing or not recognised.`); return }
    const k = keyOf(branch, adm, name)
    const found = byKey.get(k)
    if (found) {
      if (found.className === className && (found.active !== false) === active) { result.unchanged++; return }
      result.updated++
      jobs.push(() => s.payload.update({ collection: 'students', id: found.id, ...opts, data: { className, active } }))
    } else {
      result.created++
      byKey.set(k, { id: '', name, admissionNumber: adm, branch, className, active } as never)
      // Every student added this way gets their own access code, needed alongside the roll
      // number to log in. Collected into result.codes so the admin can print and hand them out.
      jobs.push(async () => {
        const { accessCode } = await createStudentWithCode(s.payload, { name, admissionNumber: adm, branch, className, active, school: s.school.id }, opts)
        result.codes.push({ name, admissionNumber: adm, branch: labelOf(s.school, branch), className, accessCode })
      })
    }
  })
  // Small parallel batches (matching the database's small connection pool) keep this chunk quick
  // without the writes queuing up behind each other.
  for (let i = 0; i < jobs.length; i += 5) await Promise.all(jobs.slice(i, i + 5).map(j => j()))
  result.codes.sort((a, b) => a.className.localeCompare(b.className) || a.admissionNumber.localeCompare(b.admissionNumber, undefined, { numeric: true }))
  const nextOffset = safeOffset + slice.length
  return { ok: true, result, done: nextOffset >= body.length, nextOffset, totalRows: body.length }
}

/* ------------------------- AI sentence suggestions ------------------------- */

/**
 * Suggests CBSE-level spoken-English sentences for a class, using Google Gemini.
 * Teachers always review and edit before publishing — nothing is published automatically.
 */
export async function suggestSentences(input: { className: string; count: number; theme?: string; exclude?: string[] }): Promise<{ ok: true; sentences: string[]; source: 'built-in' | 'google' } | Fail> {
  const s = await staffWriter()
  if (isFail(s)) return s
  const className = CLASS_OPTIONS.find(c => c === input?.className)
  if (!className) return { ok: false, error: 'Please choose a class first.' }
  const count = Math.min(Math.max(Number(input?.count) || 5, 1), 10)
  const theme = typeof input?.theme === 'string' && input.theme ? input.theme as Theme : undefined
  const exclude = Array.isArray(input?.exclude) ? input.exclude.filter((x): x is string => typeof x === 'string').slice(0, 200) : []

  // A Google key is optional. If the school has added one, use it for fresh wording; otherwise
  // the built-in graded sentence bank is used, which needs no key, no internet and no payment.
  if (aiConfigured()) {
    const r = await generateSentencesAI(className, count, theme)
    if (r.ok) return { ok: true, sentences: r.sentences, source: 'google' }
  }
  const sentences = pickSentences(className, count, theme, exclude)
  if (!sentences.length) return { ok: false, error: `No more new suggestions for ${className} with this theme. Try another theme, or write your own.` }
  return { ok: true, sentences, source: 'built-in' }
}
