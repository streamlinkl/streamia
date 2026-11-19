// Android App Links verification. The SHA-256 fingerprint of the Play signing
// certificate only exists once the Android app is built/uploaded, so it comes
// from ANDROID_SHA256_CERT_FINGERPRINTS (comma-separated); empty until then.
export const dynamic = 'force-dynamic'

export function GET() {
  const fingerprints = (process.env.ANDROID_SHA256_CERT_FINGERPRINTS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (fingerprints.length === 0) return Response.json([])
  return Response.json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: 'co.streamia.app', sha256_cert_fingerprints: fingerprints },
    },
  ])
}
