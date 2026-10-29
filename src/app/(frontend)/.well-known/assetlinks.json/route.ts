// Digital Asset Links: proves to Android that the Play Store app owns this website,
// so the app opens full-screen without a browser bar. Set ANDROID_CERT_SHA256 to the
// app-signing SHA-256 fingerprint(s) from Play Console (comma separated).
export const dynamic = 'force-dynamic'

const ANDROID_PACKAGE = 'com.manasinternationalschool.misspokenenglish'

export function GET() {
  const fingerprints = (process.env.ANDROID_CERT_SHA256 ?? '').split(',').map(s => s.trim().toUpperCase()).filter(Boolean)
  const body = fingerprints.length
    ? [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: process.env.ANDROID_PACKAGE_NAME || ANDROID_PACKAGE, sha256_cert_fingerprints: fingerprints } }]
    : []
  return Response.json(body, { headers: { 'Cache-Control': 'public, max-age=300' } })
}
