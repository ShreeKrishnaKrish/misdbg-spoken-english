// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import 'server-only'

import { cookies } from 'next/headers'
import { getPayloadClient } from './payload'
import { schoolIdOf } from './access'
import { schoolById } from './school'

const STAFF_COOKIE = 'mis-staff-session'
const COOKIE = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
}

// Both teacher accounts (staff-users) and full admins (admins) can use /staff.
// Fixed: previously only staff-users could sign in, so the school admin account was rejected.
const STAFF_COLLECTIONS = ['staff-users', 'admins'] as const

export async function currentStaffUser() {
  const token = (await cookies()).get(STAFF_COOKIE)?.value
  if (!token) return null
  // Use only our own cookie (not the /admin cookie) so sign-in state is predictable.
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })
  if (!user || !STAFF_COLLECTIONS.includes(user.collection as never)) return null
  if (user.collection === 'staff-users' && (user as { active?: boolean }).active === false) return null
  // Everything on /staff is for the person's own school, taken from their account on the server.
  const school = await schoolById(schoolIdOf(user))
  if (!school || !school.active) return null
  return { payload, user, school }
}

export async function loginStaffUser(email: string, password: string) {
  const payload = await getPayloadClient()
  for (const collection of STAFF_COLLECTIONS) {
    try {
      const result = await payload.login({ collection, data: { email, password } })
      if (!result.token || !result.user) continue
      if (collection === 'staff-users' && (result.user as { active?: boolean }).active === false) return null
      const school = await schoolById(schoolIdOf(result.user as never))
      if (!school || !school.active) return null
      ;(await cookies()).set(STAFF_COOKIE, result.token, { ...COOKIE, expires: result.exp ? new Date(result.exp * 1000) : undefined })
      return result.user
    } catch {
      // Wrong password or no such user in this collection – try the next one.
    }
  }
  return null
}

export async function logoutStaffUser() {
  ;(await cookies()).set(STAFF_COOKIE, '', { ...COOKIE, maxAge: 0 })
}
