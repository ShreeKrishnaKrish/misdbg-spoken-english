// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// ---------------------------------------------------------
// Who may see or change what. Three rules:
//  1. Every record belongs to one school; a signed-in person only ever
//     reaches their own school's records. The school always comes from the
//     person's own account on the server, never from what the browser sends.
//  2. Teacher accounts (staff-users) work only through this app's own
//     screens (the /staff server actions). Payload's REST API at /api/*
//     refuses them, so a teacher's login token cannot be used to list,
//     change or delete records directly.
//  3. Platform admins (emails in PLATFORM_ADMIN_EMAILS) manage every school.
//     When that setting is empty there are none, and nobody can add schools.
// =========================================================
import { APIError, type Access, type CollectionBeforeValidateHook, type Field, type PayloadRequest } from 'payload'
import { STUDENT_COOKIE, readCookie, verifyStudentToken } from './student-session'

type AnyUser = PayloadRequest['user'] | null | undefined
type Rel = string | number | { id: string | number } | null | undefined

/** The id from a relationship value, whether or not it was populated. */
export const relId = (v: Rel | unknown): string => (v && typeof v === 'object' ? String((v as { id: unknown }).id ?? '') : v === null || v === undefined ? '' : String(v))

/** The school a signed-in admin or teacher belongs to ('' if none). */
export const schoolIdOf = (u: AnyUser): string => relId((u as { school?: Rel } | null | undefined)?.school)

const platformEmails = () => (process.env.PLATFORM_ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean)

/** iYUKNAVA platform admin: an /admin account whose email is listed in PLATFORM_ADMIN_EMAILS. */
export function isPlatformAdmin(u: AnyUser): boolean {
  if (!u || u.collection !== 'admins') return false
  const email = String((u as { email?: unknown }).email ?? '').toLowerCase()
  return Boolean(email) && platformEmails().includes(email)
}

const isSchoolAdmin = (req: PayloadRequest) => req.user?.collection === 'admins'
/** A teacher, acting through this app's own server code (never the REST API). */
const isStaffInApp = (req: PayloadRequest) =>
  req.user?.collection === 'staff-users' && req.payloadAPI === 'local' && (req.user as { active?: boolean }).active !== false

/** Limits a query to the person's own school. */
function ownSchool(req: PayloadRequest) {
  if (isPlatformAdmin(req.user)) return true
  const id = schoolIdOf(req.user)
  return id ? { school: { equals: id } } : false
}

/** School admins, and teachers through the app. Always limited to their own school. */
export const adminOrStaff: Access = ({ req }) => (isSchoolAdmin(req) || isStaffInApp(req) ? ownSchool(req) : false)
/** Kept for older imports: same as adminOrStaff. */
export const isAdmin = adminOrStaff
/** School admins only (e.g. deleting students). Limited to their own school. */
export const adminOnly: Access = ({ req }) => (isSchoolAdmin(req) ? ownSchool(req) : false)

/** Admins/teachers see their school's rows; a signed-in student only sees rows they own. */
export const adminOrOwnStudent: Access = ({ req }) => {
  if (isSchoolAdmin(req) || isStaffInApp(req)) return ownSchool(req)
  if (req.user) return false
  const sid = verifyStudentToken(readCookie(req.headers.get('cookie'), STUDENT_COOKIE), req.payload.secret)
  return sid ? { student: { equals: sid } } : false
}

/** The "school" field every school-owned collection has. Only platform admins see or set it. */
export const schoolField: Field = {
  name: 'school', type: 'relationship', relationTo: 'schools', required: true, index: true,
  admin: { position: 'sidebar', condition: (_d, _s, ctx) => isPlatformAdmin((ctx as { user?: AnyUser })?.user) },
}

const refuse = (msg: string, status = 403) => new APIError(msg, status, undefined, true)

/**
 * For records created by a signed-in person (students, assignments, staff accounts):
 * the school is the person's own, whatever the browser sent. Moving a record to another
 * school is for platform admins only. Server code acting without a user must name the school.
 */
export const assignSchool: CollectionBeforeValidateHook = async ({ data, req, operation, originalDoc, collection }) => {
  if (!data) return data
  const u = req.user
  if (u && !isPlatformAdmin(u)) {
    const mine = schoolIdOf(u)
    if (!mine) throw refuse('Your account has no school. Ask the iYUKNAVA team.')
    data.school = operation === 'update' && originalDoc ? relId(originalDoc.school) || mine : mine
  } else if (operation === 'create' && !relId(data.school)) {
    let fallback = schoolIdOf(u)
    // The /admin "Create first user" screen runs with nobody signed in: that first admin
    // belongs to the default school.
    if (!fallback && !u && collection?.slug === 'admins') fallback = await defaultSchoolId(req)
    if (!fallback) throw refuse('A school is needed for this record.', 400)
    data.school = fallback
  } else if (operation === 'update' && data.school === undefined && originalDoc) {
    data.school = relId(originalDoc.school)
  }
  return data
}

/**
 * For records that hang off a student (recordings, submissions, assembly entries): the
 * school is always the student's, and any assignment named must be from the same school.
 */
export const inheritSchoolFromStudent: CollectionBeforeValidateHook = async ({ data, req, operation, originalDoc }) => {
  if (!data) return data
  const studentId = relId(data.student ?? originalDoc?.student)
  if (operation === 'update' && data.student === undefined && data.assignment === undefined) {
    data.school = relId(originalDoc?.school)
    return data
  }
  if (!studentId) return data // "required" validation will report it
  const st = await req.payload.findByID({ collection: 'students', id: studentId, depth: 0, overrideAccess: true, disableErrors: true, req })
  if (!st) throw refuse('Student not found.', 400)
  const school = relId(st.school)
  const assignmentId = relId(data.assignment ?? originalDoc?.assignment)
  if (assignmentId) {
    const a = await req.payload.findByID({ collection: 'assignments', id: assignmentId, depth: 0, overrideAccess: true, disableErrors: true, req })
    if (!a || relId(a.school) !== school) throw refuse('That assignment is not from this student\'s school.', 400)
  }
  if (req.user && !isPlatformAdmin(req.user) && schoolIdOf(req.user) !== school) throw refuse('That student is not in your school.')
  data.school = school
  return data
}

/** The id of the default school (Manas), or ''. */
export async function defaultSchoolId(req: PayloadRequest): Promise<string> {
  const { docs } = await req.payload.find({ collection: 'schools', where: { isDefault: { equals: true } }, limit: 1, depth: 0, overrideAccess: true, req })
  return docs[0] ? String(docs[0].id) : ''
}

/** The branch codes a school uses. */
export async function schoolBranchCodes(req: PayloadRequest, schoolId: string): Promise<string[]> {
  if (!schoolId) return []
  const s = await req.payload.findByID({ collection: 'schools', id: schoolId, depth: 0, overrideAccess: true, disableErrors: true, req })
  return (s?.branches ?? []).map(b => String(b.code))
}

/** Branch values on students/assignments must be branches of that record's school. Runs after assignSchool. */
export const checkBranches = (field: 'branch' | 'branches'): CollectionBeforeValidateHook => async ({ data, req }) => {
  if (!data || data[field] === undefined) return data
  const codes = await schoolBranchCodes(req, relId(data.school))
  const given = ([] as unknown[]).concat(data[field] ?? []).map(String)
  const bad = given.filter(b => !codes.includes(b))
  if (bad.length) throw refuse(`Branch "${bad[0]}" is not a branch of this school.`, 400)
  return data
}
