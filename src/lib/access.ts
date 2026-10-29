import type { Access } from 'payload'
import { STUDENT_COOKIE, readCookie, verifyStudentToken } from './student-session'

export const isAdmin: Access = ({ req }) => req.user?.collection === 'admins' || req.user?.collection === 'staff-users'

/** Admins see everything; a signed-in student only sees rows they own. */
export const adminOrOwnStudent: Access = ({ req }) => {
  if (req.user?.collection === 'admins' || req.user?.collection === 'staff-users') return true
  const sid = verifyStudentToken(readCookie(req.headers.get('cookie'), STUDENT_COOKIE), req.payload.secret)
  return sid ? { student: { equals: sid } } : false
}
