// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// ---------------------------------------------------------
// Which school a request is for.
//  - Signed-in students, teachers and admins: always the school on their
//    own record (looked up on the server).
//  - A visitor on the student login page: the school whose web address
//    this is; otherwise the school named by a  /?school=CODE  link (kept
//    in a cookie); otherwise the default school (Manas). So the existing
//    address keeps meaning Manas.
// =========================================================
import 'server-only'
import { cookies, headers } from 'next/headers'
import { getPayloadClient } from './payload'
import type { School } from '@/payload-types'

export const SCHOOL_COOKIE = 'se-school'

export type SchoolCtx = {
  id: string
  name: string
  code: string
  active: boolean
  isDefault: boolean
  portalSchoolId: string
  branches: { code: string; label: string }[]
}

const toCtx = (s: School): SchoolCtx => ({
  id: String(s.id),
  name: s.name,
  code: s.code,
  active: s.active !== false,
  isDefault: Boolean(s.isDefault),
  portalSchoolId: String(s.portalSchoolId ?? '').trim(),
  branches: (s.branches ?? []).map(b => ({ code: String(b.code), label: String(b.label) })),
})

// Schools change rarely; a short cache saves a query on every request.
const cache = new Map<string, { at: number; v: SchoolCtx | null }>()
const TTL = 30_000
async function cached(key: string, load: () => Promise<SchoolCtx | null>) {
  const c = cache.get(key)
  if (c && Date.now() - c.at < TTL) return c.v
  const v = await load()
  cache.set(key, { at: Date.now(), v })
  return v
}

export async function schoolById(id: unknown): Promise<SchoolCtx | null> {
  const sid = id && typeof id === 'object' ? String((id as { id: unknown }).id) : String(id ?? '')
  if (!sid) return null
  return cached(`id:${sid}`, async () => {
    const payload = await getPayloadClient()
    const s = await payload.findByID({ collection: 'schools', id: sid, depth: 0, overrideAccess: true, disableErrors: true })
    return s ? toCtx(s) : null
  })
}

async function findOne(key: string, where: object) {
  return cached(key, async () => {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({ collection: 'schools', where: where as never, limit: 1, depth: 0, overrideAccess: true })
    return docs[0] ? toCtx(docs[0]) : null
  })
}

export const defaultSchool = () => findOne('default', { isDefault: { equals: true } })
export const schoolByCode = (code: string) => /^[A-Z0-9]{2,12}$/.test(code) ? findOne(`code:${code}`, { code: { equals: code } }) : Promise.resolve(null)
export const schoolByHost = (host: string) => host ? findOne(`host:${host}`, { 'hosts.host': { equals: host } }) : Promise.resolve(null)

/** The school a not-yet-signed-in visitor is on. Never null while a default school exists. */
export async function schoolForVisitor(): Promise<SchoolCtx | null> {
  const host = ((await headers()).get('host') || '').toLowerCase().split(':')[0]
  const byHost = await schoolByHost(host)
  if (byHost) return byHost
  const code = String((await cookies()).get(SCHOOL_COOKIE)?.value || '').toUpperCase()
  const byCode = code ? await schoolByCode(code) : null
  if (byCode) return byCode
  return defaultSchool()
}

/** Branch label a student sees -> stored code, for this school. */
export const branchCode = (s: SchoolCtx, label: unknown) => s.branches.find(b => b.label === label)?.code ?? null
/** Stored code -> label, for this school. */
export const branchLabel = (s: SchoolCtx | null, code: unknown) => s?.branches.find(b => b.code === code)?.label ?? String(code ?? '')

/**
 * Where a school's recordings are kept in the private bucket. Manas (the default
 * school) keeps the original "students/…" folders; other schools get their own
 * "schools/<CODE>/students/…" folder.
 */
export const storagePrefix = (s: SchoolCtx) => (s.isDefault ? '' : `schools/${s.code.toLowerCase()}/`)
