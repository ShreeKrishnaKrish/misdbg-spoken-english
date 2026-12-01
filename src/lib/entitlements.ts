// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// ---------------------------------------------------------
// Is Spoken English in this school's plan?
// Asks the iYUKNAVA staff portal (its read-only service-entitlements check),
// server to server, with PORTAL_SERVICE_KEY. The answer is kept for a minute.
//
//  - Portal link not set up (PORTAL_URL / PORTAL_SERVICE_KEY empty):
//    every active school is allowed — exactly the old behaviour.
//  - School not linked to the portal yet: the default school (Manas) is
//    allowed; any other school is paused until it is linked.
//  - Portal unreachable: the last answer is used; with none, allowed.
//    A network problem never locks a school out.
// When a school is paused nothing is deleted: teachers can still look at
// everything, but nothing new can be published, recorded or reviewed.
// =========================================================
import 'server-only'
import type { SchoolCtx } from './school'

export const FEATURE = 'FEATURE_SPOKEN_ENGLISH'
export type Access = { allowed: true } | { allowed: false; reason: 'inactive' | 'not-linked' | 'paused' | 'not-in-plan'; plan?: string; message: string }

const PAUSED = new Set(['SUSPENDED', 'CANCELLED', 'EXPIRED'])
const last = new Map<string, { at: number; v: Access }>()
const FRESH_MS = 60_000

const studentMsg = 'Spoken English practice is paused for your school right now. Your recordings are safe. Please ask your class teacher or the school office.'

export function messageFor(a: Access, who: 'student' | 'staff'): string {
  if (a.allowed) return ''
  return who === 'student' ? studentMsg : a.message
}

export async function spokenEnglishAccess(school: SchoolCtx | null): Promise<Access> {
  if (!school) return { allowed: false, reason: 'inactive', message: 'School not found.' }
  if (!school.active) return { allowed: false, reason: 'inactive', message: `${school.name} is switched off on iYUKNAVA. No data has been deleted. Contact the iYUKNAVA team.` }
  const url = (process.env.PORTAL_URL || '').replace(/\/+$/, '')
  const key = process.env.PORTAL_SERVICE_KEY || ''
  if (!url || !key) return { allowed: true }
  if (!school.portalSchoolId) {
    return school.isDefault ? { allowed: true } : { allowed: false, reason: 'not-linked', message: `${school.name} is not linked to an iYUKNAVA plan yet, so Spoken English is paused. Contact the iYUKNAVA team.` }
  }
  const c = last.get(school.id)
  if (c && Date.now() - c.at < FRESH_MS) return c.v
  try {
    const r = await fetch(`${url}/api/platform/service-entitlements?school=${encodeURIComponent(school.portalSchoolId)}`, {
      headers: { 'x-service-key': key }, cache: 'no-store', signal: AbortSignal.timeout(4000),
    })
    if (!r.ok) throw new Error(`portal answered ${r.status}`)
    const j = await r.json() as { features?: string[]; effective?: string; plan?: { name?: string } | null; school?: { active?: boolean } }
    const plan = j.plan?.name || undefined
    let v: Access
    if (j.school?.active === false) v = { allowed: false, reason: 'inactive', message: `${school.name} is switched off on iYUKNAVA. No data has been deleted.` }
    else if (Array.isArray(j.features) && j.features.includes(FEATURE)) v = { allowed: true }
    else if (j.effective && PAUSED.has(j.effective)) v = { allowed: false, reason: 'paused', plan, message: `Spoken English is paused while ${school.name}'s subscription is ${j.effective.toLowerCase()}. No data has been deleted — everything comes back when the subscription is active again.` }
    else v = { allowed: false, reason: 'not-in-plan', plan, message: `Spoken English is not included in ${school.name}'s ${plan ?? 'current'} plan. It is available on Professional. Ask your director to upgrade.` }
    last.set(school.id, { at: Date.now(), v })
    return v
  } catch (e) {
    console.error('[entitlements] portal check failed, using last answer:', (e as Error).message)
    return c?.v ?? { allowed: true }
  }
}

/** For tests. */
export function forgetAccess() { last.clear() }
