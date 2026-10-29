import crypto from 'crypto'

// Students have no password, so after the server verifies their school record we
// issue a signed, httpOnly cookie containing their student ID and an expiry.
export const STUDENT_COOKIE = 'mis-student'
export const STUDENT_MAX_AGE = 60 * 60 * 24 * 30

const sign = (body: string, secret: string) => crypto.createHmac('sha256', secret).update(body).digest('base64url')

export function signStudent(id: string, secret: string) {
  const body = `${id}.${Math.floor(Date.now() / 1000) + STUDENT_MAX_AGE}`
  return `${body}.${sign(body, secret)}`
}

export function verifyStudentToken(token: string | undefined | null, secret: string): string | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [id, exp, sig] = parts
  const expected = Buffer.from(sign(`${id}.${exp}`, secret))
  const got = Buffer.from(sig)
  if (expected.length !== got.length || !crypto.timingSafeEqual(expected, got)) return null
  if (!(Number(exp) > Date.now() / 1000)) return null
  return id
}

export function readCookie(header: string | null, name: string) {
  if (!header) return undefined
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim())
  }
  return undefined
}
