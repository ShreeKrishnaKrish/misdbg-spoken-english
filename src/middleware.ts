// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// =========================================================
import { NextResponse, type NextRequest } from 'next/server'

// Extra lock in front of the admin backend (/admin and its API at /api), on top of the
// normal email+password sign-in. Without the secret link below, the sign-in page itself
// is not reachable — stops automated bots that scan the internet for admin panels.
//
// How it works: visit https://<your-site>/admin?key=<ADMIN_GATE_KEY> once. This sets a
// private cookie in your browser for 180 days, then redirects to the clean /admin address
// with the key removed from the visible URL. After that, just open /admin normally.
//
// Setup: in Vercel, add an environment variable ADMIN_GATE_KEY with a long random value
// (the same way PAYLOAD_SECRET was generated). Leave it unset to turn this lock off.
const GATE_COOKIE = 'mis-admin-gate'
const GATE_MAX_AGE = 180 * 24 * 60 * 60

// School links: https://<site>/?school=ABC remembers school ABC on this phone (a plain
// cookie with just the code), then shows the clean address. The server still looks the
// code up and checks it on every login — the cookie only says which school's login page
// to show. Same value as SCHOOL_COOKIE in lib/school.ts.
const SCHOOL_COOKIE = 'se-school'

export function middleware(req: NextRequest) {
  const { pathname: path, searchParams: params } = req.nextUrl
  if (!path.startsWith('/admin') && !path.startsWith('/api')) {
    const code = (params.get('school') || '').trim().toUpperCase()
    if (!/^[A-Z0-9]{2,12}$/.test(code)) return NextResponse.next()
    const clean = req.nextUrl.clone()
    clean.searchParams.delete('school')
    const res = NextResponse.redirect(clean)
    res.cookies.set(SCHOOL_COOKIE, code, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 365 * 24 * 60 * 60 })
    return res
  }

  const gateKey = process.env.ADMIN_GATE_KEY
  if (!gateKey) return NextResponse.next() // not configured: no extra lock

  const { pathname, searchParams } = req.nextUrl
  if (req.cookies.get(GATE_COOKIE)?.value === gateKey) return NextResponse.next()

  if (searchParams.get('key') === gateKey) {
    const clean = req.nextUrl.clone()
    clean.searchParams.delete('key')
    const res = NextResponse.redirect(clean)
    res.cookies.set(GATE_COOKIE, gateKey, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: GATE_MAX_AGE,
    })
    return res
  }

  // No valid key: pretend this address does not exist, rather than showing a login page to find.
  if (pathname.startsWith('/api')) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return new NextResponse('Not found', { status: 404 })
}

export const config = {
  matcher: ['/', '/admin', '/admin/:path*', '/api/:path*'],
}
