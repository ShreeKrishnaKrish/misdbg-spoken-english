'use server'

import { cookies, headers } from 'next/headers'
import { getPayloadClient } from '@/lib/payload'
import { CLASS_OPTIONS } from '@/collections/Students'
import { STUDENT_COOKIE, STUDENT_MAX_AGE, signStudent, verifyStudentToken } from '@/lib/student-session'
import { currentStaffUser, loginStaffUser, logoutStaffUser } from '@/lib/staff-auth'
import type { Where } from 'payload'
import type { Student } from '@/payload-types'

export type Branch = 'Laxmipur' | 'BMP'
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

const BRANCHES = { Laxmipur: 'laxmipur', BMP: 'bmp' } as const
const branchLabel = (b: string): Branch => (b === 'bmp' ? 'BMP' : 'Laxmipur')
const normAdm = (s: string) => s.toUpperCase().replace(/\s+/g, '')
/** Roll numbers: "007" and "7" are the same student. Non-numeric values (old imports) compare as text. */
const normRoll = (s: string) => { const t = normAdm(s); return /^\d+$/.test(t) ? String(Number(t)) : t }
const tail = (adm: string) => adm.slice(-3)
const idOf = (v: unknown) => (v && typeof v === 'object' ? String((v as { id: unknown }).id) : String(v ?? ''))
const GENERIC = "We couldn't find these details. Please check them or ask your class teacher."
const STATUS: Record<string, SStatus> = { submitted: 'Submitted', accepted: 'Accepted', rerecord: 'Re-record Requested' }
const ADMIN_STATUS: Record<string, AdminStatus> = { ...STATUS, replaced: 'Replaced' }
// Servers (Vercel) run in UTC, so always format times in Indian Standard Time.
const TZ = 'Asia/Kolkata'
const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString('en-IN', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : undefined)
const due = (d?: string | null) => (d ? new Date(d).toLocaleDateString('en-IN', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' }) : undefined)
const videoUrl = (v: unknown) => { const id = idOf(v); return id ? `/video/${id}` : undefined }
const profileOf = (s: Pick<Student, 'id' | 'name' | 'branch' | 'className' | 'admissionNumber'>): StudentProfile => ({ id: String(s.id), name: s.name, branch: branchLabel(s.branch), className: s.className, admTail: tail(s.admissionNumber) })

// Best-effort, per-instance attempt limiter for student login.
const attempts = new Map<string, { n: number; t: number }>()
async function limited() {
  const key = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const now = Date.now()
  const a = attempts.get(key)
  if (!a || now - a.t > 10 * 60_000) { attempts.set(key, { n: 1, t: now }); return false }
  a.n += 1
  // Generous limit: a whole class may log in together from the same school Wi-Fi address.
  return a.n > 60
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

function parse(input: { branch: string; className: string; admissionNumber: string }) {
  const raw = typeof input?.admissionNumber === 'string' ? input.admissionNumber.trim() : ''
  const branch = BRANCHES[input?.branch as keyof typeof BRANCHES]
  const className = CLASS_OPTIONS.find(c => c === input?.className)
  if (!branch || !className || !ROLL_RE.test(raw) || Number(raw) < 1) return null
  return { adm: String(Number(raw)), branch, className }
}
const BAD_INPUT = 'Please choose your school and class, then type your roll number (numbers only, e.g. 12).'

async function matches(q: { adm: string; branch: string; className: string }) {
  const payload = await getPayloadClient()
  // Anonymous login lookup: access is bypassed only for this narrow, server-side match.
  const { docs } = await payload.find({
    collection: 'students', overrideAccess: true, depth: 0, pagination: false,
    where: { and: [{ branch: { equals: q.branch } }, { className: { equals: q.className } }] },
    select: { name: true, admissionNumber: true, active: true, branch: true, className: true },
  })
  return docs.filter(d => normRoll(d.admissionNumber) === q.adm)
}

export async function lookupStudent(input: { branch: string; className: string; admissionNumber: string }): Promise<LookupResult | Fail> {
  const q = parse(input)
  if (!q) return { ok: false, error: BAD_INPUT }
  if (await limited()) return { ok: false, error: 'Too many attempts. Please wait 10 minutes or ask your class teacher.' }
  const found = await matches(q)
  // New roll number in this class: the app will ask for the student's name.
  if (!found.length) return { ok: true, matches: [], isNew: true }
  const active = found.filter(d => d.active !== false)
  if (!active.length) return { ok: false, error: 'This account is turned off. Please contact the school office.' }
  return { ok: true, matches: active.map(d => ({ id: String(d.id), display: maskName(d.name) })), isNew: false }
}

/** First login for a roll number: create the student and sign them in. */
export async function registerStudent(input: { branch: string; className: string; admissionNumber: string; name: string }): Promise<{ ok: true; student: StudentProfile } | Fail> {
  const q = parse(input)
  if (!q) return { ok: false, error: BAD_INPUT }
  const name = typeof input?.name === 'string' ? cleanName(input.name) : ''
  if (!NAME_RE.test(name) || name.replace(/[^A-Za-z]/g, '').length < 2) return { ok: false, error: 'Please type your full name in English letters, e.g. Priya Kumari.' }
  if (await limited()) return { ok: false, error: 'Too many attempts. Please wait 10 minutes or ask your class teacher.' }
  // Someone may have registered this roll number a moment ago: never create a second one.
  if ((await matches(q)).length) return { ok: false, error: 'This roll number is already registered in your class. Tap Continue again to find your name, or ask your class teacher.' }
  const payload = await getPayloadClient()
  const st = await payload.create({ collection: 'students', overrideAccess: true, data: { name, admissionNumber: q.adm, branch: q.branch as Student['branch'], className: q.className, active: true } })
  ;(await cookies()).set(STUDENT_COOKIE, signStudent(String(st.id), payload.secret), { ...COOKIE, maxAge: STUDENT_MAX_AGE })
  return { ok: true, student: profileOf(st) }
}

export async function confirmStudent(input: { branch: string; className: string; admissionNumber: string; id: string }): Promise<{ ok: true; student: StudentProfile } | Fail> {
  const q = parse(input)
  if (!q || typeof input?.id !== 'string') return { ok: false, error: GENERIC }
  const match = (await matches(q)).find(d => String(d.id) === input.id)
  if (!match) return { ok: false, error: GENERIC }
  if (match.active === false) return { ok: false, error: 'This account is turned off. Please contact the school office.' }
  const payload = await getPayloadClient()
  ;(await cookies()).set(STUDENT_COOKIE, signStudent(String(match.id), payload.secret), { ...COOKIE, maxAge: STUDENT_MAX_AGE })
  return { ok: true, student: profileOf(match as Student) }
}

async function currentStudent() {
  const payload = await getPayloadClient()
  const sid = verifyStudentToken((await cookies()).get(STUDENT_COOKIE)?.value, payload.secret)
  if (!sid) return null
  const st = await payload.findByID({ collection: 'students', id: sid, overrideAccess: true, depth: 0, disableErrors: true })
  if (!st || st.active === false) return null
  return { payload, student: st }
}

export async function studentMe(): Promise<StudentProfile | null> {
  const s = await currentStudent()
  return s ? profileOf(s.student) : null
}

export async function studentLogout() {
  ;(await cookies()).set(STUDENT_COOKIE, '', { ...COOKIE, maxAge: 0 })
}

/** Published assignments for the signed-in student's branch and class, with their latest submission per sentence. */
export async function studentDashboard(): Promise<{ ok: true; assignments: AssignmentView[] } | Fail> {
  const s = await currentStudent()
  if (!s) return { ok: false, error: 'Your session has ended. Please log in again.' }
  const { payload, student } = s
  const { docs: assignments } = await payload.find({
    collection: 'assignments', overrideAccess: true, depth: 0, pagination: false, sort: '-createdAt',
    where: { and: [{ status: { in: ['published', 'closed'] } }, { branches: { in: [student.branch] } }, { classes: { in: [student.className] } }] },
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
const EXPIRED: Fail = { ok: false, error: 'Your session has expired. Please sign in again.' }

export async function staffSession(): Promise<{ email: string } | null> {
  const s = await staffUser()
  return s ? { email: String(s.user.email) } : null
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
  const c = (collection: 'students' | 'assignments' | 'submissions', where?: object) => s.payload.count({ collection, overrideAccess: false, user: s.user, where: where as never }).then(r => r.totalDocs)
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
  const { docs } = await s.payload.find({ collection: 'assignments', overrideAccess: false, user: s.user, depth: 0, pagination: false, sort: '-createdAt' })
  return { ok: true, items: docs.map(a => ({ id: String(a.id), title: a.title, week: a.weekLabel || '', deadline: due(a.deadline), deadlineISO: a.deadline ?? undefined, status: a.status, branches: (a.branches ?? []).map(branchLabel), classes: a.classes ?? [], sentences: (a.sentences ?? []).map(x => x.text) })) }
}

export async function saveAssignment(input: { title: string; week: string; deadline: string; branches: string[]; classes: string[]; sentences: string[]; publish: boolean }): Promise<{ ok: true } | Fail> {
  const s = await staffUser()
  if (!s) return EXPIRED
  const title = String(input?.title ?? '').trim().slice(0, 140)
  const sentences = (Array.isArray(input?.sentences) ? input.sentences : []).map(x => String(x).trim().slice(0, 300)).filter(Boolean)
  const branches = (Array.isArray(input?.branches) ? input.branches : []).map(b => BRANCHES[b as Branch]).filter(Boolean)
  const classes = (Array.isArray(input?.classes) ? input.classes : []).filter(c => (CLASS_OPTIONS as readonly string[]).includes(c)) as Student['className'][]
  if (!title) return { ok: false, error: 'Add a title.' }
  if (!branches.length || !classes.length) return { ok: false, error: 'Choose at least one branch and one class.' }
  if (!sentences.length) return { ok: false, error: 'Add at least one sentence.' }
  const deadline = input?.deadline && !Number.isNaN(Date.parse(input.deadline)) ? new Date(`${input.deadline.slice(0, 10)}T23:59:00+05:30`).toISOString() : undefined
  await s.payload.create({ collection: 'assignments', overrideAccess: false, user: s.user, data: { title, weekLabel: String(input?.week ?? '').trim().slice(0, 40) || undefined, branches, classes, deadline, status: input?.publish ? 'published' : 'draft', sentences: sentences.map(text => ({ text })) } })
  return { ok: true }
}

export async function setAssignmentStatus(id: string, status: 'draft' | 'published' | 'closed'): Promise<{ ok: true } | Fail> {
  const s = await staffUser()
  if (!s) return EXPIRED
  if (!['draft', 'published', 'closed'].includes(status)) return { ok: false, error: 'Unknown status.' }
  await s.payload.update({ collection: 'assignments', id, overrideAccess: false, user: s.user, data: { status } })
  return { ok: true }
}

/** Deletes an assignment only when no student has submitted a video for it; otherwise it should be closed. */
export async function deleteAssignment(id: string): Promise<{ ok: true } | Fail> {
  const s = await staffUser()
  if (!s) return EXPIRED
  if (typeof id !== 'string' || !id) return { ok: false, error: 'Assignment not found.' }
  const { totalDocs } = await s.payload.count({ collection: 'submissions', overrideAccess: false, user: s.user, where: { assignment: { equals: id } } })
  if (totalDocs > 0) return { ok: false, error: 'Students have already submitted videos for this assignment. Close it instead so their work is kept.' }
  await s.payload.delete({ collection: 'assembly-entries', overrideAccess: false, user: s.user, where: { assignment: { equals: id } } })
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
  const b = BRANCHES[branch as Branch]
  const c = CLASS_OPTIONS.find(x => x === className)
  if (!b || !c) return { ok: false, error: 'Choose a branch and class.' }
  const opts = { overrideAccess: false as const, user: s.user, depth: 0, pagination: false as const }
  const { docs: asg } = await s.payload.find({ collection: 'assignments', ...opts, sort: '-createdAt', where: { and: [{ status: { in: ['published', 'closed'] } }, { branches: { in: [b] } }, { classes: { in: [c] } }] } })
  const a = asg.find(x => String(x.id) === assignmentId) ?? asg[0]
  const { docs: students } = await s.payload.find({ collection: 'students', ...opts, sort: 'name', where: { and: [{ branch: { equals: b } }, { className: { equals: c } }, { active: { not_equals: false } }] }, select: { name: true, admissionNumber: true } })
  if (!a) return { ok: true, assignments: [], rows: students.map(st => ({ id: String(st.id), name: st.name, admTail: tail(st.admissionNumber), got: 0, acc: 0, n: 0, score: 0, rank: 1, missing: [], assembly: false })) }
  const ids = students.map(st => st.id)
  if (!ids.length) return { ok: true, assignments: asg.map(x => ({ id: String(x.id), title: x.title })), assignmentId: String(a.id), rows: [] }
  const [{ docs: subs }, { docs: asm }] = await Promise.all([
    s.payload.find({ collection: 'submissions', ...opts, sort: '-version', where: { and: [{ assignment: { equals: a.id } }, { student: { in: ids } }] }, select: { student: true, sentenceId: true, status: true, version: true } }),
    s.payload.find({ collection: 'assembly-entries', ...opts, where: { assignment: { equals: a.id } }, select: { student: true } }),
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
  const s = await staffUser()
  if (!s) return EXPIRED
  const opts = { overrideAccess: false as const, user: s.user }
  const ids = (Array.isArray(studentIds) ? studentIds : []).map(String).slice(0, 200)
  if (!ids.length || typeof assignmentId !== 'string') return { ok: false, error: 'Nothing selected.' }
  const where: Where = { and: [{ assignment: { equals: assignmentId } }, { student: { in: ids } }] }
  if (!on) { await s.payload.delete({ collection: 'assembly-entries', ...opts, where }); return { ok: true } }
  const a = await s.payload.findByID({ collection: 'assignments', id: assignmentId, ...opts, depth: 0 })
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
    where: filter === 'submitted' ? { status: { equals: 'submitted' } } : undefined,
    populate: { students: { name: true, admissionNumber: true, branch: true, className: true }, assignments: { title: true }, 'submission-videos': { key: true }, admins: { email: true }, 'staff-users': { email: true } },
  })
  return {
    ok: true,
    items: docs.map(d => {
      const st = typeof d.student === 'object' ? d.student : null
      return {
        id: String(d.id), studentName: st?.name ?? 'Student', admTail: st ? tail(st.admissionNumber) : '', branch: branchLabel(st?.branch ?? ''), className: st?.className ?? '',
        assignment: typeof d.assignment === 'object' ? d.assignment.title : '', sentence: d.sentenceText ?? '', version: d.version, status: ADMIN_STATUS[d.status] ?? 'Submitted',
        feedback: d.feedback ?? undefined, videoUrl: videoUrl(d.video), at: fmt(d.submittedAt), reviewedAt: fmt(d.reviewedAt),
        reviewer: d.reviewedByStaff && typeof d.reviewedByStaff === 'object' ? String(d.reviewedByStaff.email) : d.reviewedBy && typeof d.reviewedBy === 'object' ? String(d.reviewedBy.email) : undefined,
      }
    }),
  }
}

export async function reviewSubmission(id: string, decision: 'accepted' | 'rerecord', feedback: string): Promise<{ ok: true } | Fail> {
  const s = await staffUser()
  if (!s) return EXPIRED
  const fb = String(feedback ?? '').trim().slice(0, 1000)
  if (decision !== 'accepted' && decision !== 'rerecord') return { ok: false, error: 'Unknown decision.' }
  if (decision === 'rerecord' && !fb) return { ok: false, error: 'Please write feedback so the student knows what to improve.' }
  if (typeof id !== 'string' || !id) return { ok: false, error: 'Video not found.' }
  const sub = await s.payload.findByID({ collection: 'submissions', id, overrideAccess: false, user: s.user, depth: 0, disableErrors: true })
  if (!sub) return { ok: false, error: 'Video not found.' }
  if (sub.status === 'replaced') return { ok: false, error: 'The student has recorded a newer version. Please review that one instead.' }
  const reviewer = s.user.collection === 'admins' ? { reviewedBy: s.user.id } : { reviewedByStaff: s.user.id }
  await s.payload.update({ collection: 'submissions', id, overrideAccess: false, user: s.user, data: { status: decision, feedback: fb || undefined, ...reviewer, reviewedAt: new Date().toISOString() } })
  return { ok: true }
}

/* ------------------------- Student roster import ------------------------- */

export type ImportResult = { created: number; updated: number; unchanged: number; errors: string[] }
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

/**
 * Optional: adds or updates students from a CSV with the columns Name, Roll Number, Branch, Class
 * (header names are flexible, extra columns are ignored). A student already on the roster
 * (same branch + roll number + name) is updated — e.g. after promotion — instead of duplicated.
 */
export async function importStudents(csv: string): Promise<{ ok: true; result: ImportResult } | Fail> {
  const s = await staffUser()
  if (!s) return EXPIRED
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
  if (rows.length > 3001) return { ok: false, error: 'Please import at most 3000 students at a time.' }

  const { docs: existing } = await s.payload.find({ collection: 'students', overrideAccess: false, user: s.user, depth: 0, pagination: false, select: { name: true, admissionNumber: true, branch: true, className: true, active: true } })
  const keyOf = (b: string, adm: string, name: string) => `${b}|${normRoll(adm)}|${name.trim().toLowerCase().replace(/\s+/g, ' ')}`
  const byKey = new Map(existing.map(d => [keyOf(d.branch, d.admissionNumber, d.name), d]))
  const result: ImportResult = { created: 0, updated: 0, unchanged: 0, errors: [] }
  const opts = { overrideAccess: false as const, user: s.user }
  const jobs: (() => Promise<unknown>)[] = []

  rows.slice(1).forEach((r, n) => {
    const line = n + 2
    const name = (r[iName] ?? '').trim().replace(/\s+/g, ' ').slice(0, 120)
    const adm = (r[iAdm] ?? '').trim().slice(0, 40)
    const bRaw = (r[iBranch] ?? '').trim().toLowerCase()
    const branch = bRaw.startsWith('lax') ? 'laxmipur' : bRaw.startsWith('bmp') ? 'bmp' : null
    const className = toClass(r[iClass] ?? '')
    const activeRaw = iActive >= 0 ? (r[iActive] ?? '').trim().toLowerCase() : ''
    const active = !['no', 'false', '0', 'inactive', 'left', 'n'].includes(activeRaw)
    if (!name || !adm || !branch || !className) { if (result.errors.length < 50) result.errors.push(`Row ${line}: ${!name ? 'name' : !adm ? 'roll number' : !branch ? 'branch (use Laxmipur or BMP)' : 'class'} missing or not recognised.`); return }
    const k = keyOf(branch, adm, name)
    const found = byKey.get(k)
    if (found) {
      if (found.className === className && (found.active !== false) === active) { result.unchanged++; return }
      result.updated++
      jobs.push(() => s.payload.update({ collection: 'students', id: found.id, ...opts, data: { className, active } }))
    } else {
      result.created++
      byKey.set(k, { id: '', name, admissionNumber: adm, branch, className, active } as never)
      jobs.push(() => s.payload.create({ collection: 'students', ...opts, data: { name, admissionNumber: adm, branch, className, active } }))
    }
  })
  // Small parallel batches keep the import fast without overloading the database.
  for (let i = 0; i < jobs.length; i += 10) await Promise.all(jobs.slice(i, i + 10).map(j => j()))
  return { ok: true, result }
}
