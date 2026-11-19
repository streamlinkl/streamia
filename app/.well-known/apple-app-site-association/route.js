// iOS universal links: email links (reset password / verify email) and public
// profile links open the StreamLink app when it is installed. Apple fetches
// this file through its CDN; it must be JSON with no redirect.
const APP_ID = '22TYNRRTL4.co.streamia.app'

export const dynamic = 'force-static'

export function GET() {
  return Response.json({
    applinks: {
      details: [
        {
          appIDs: [APP_ID],
          components: [
            { '/': '/reset-password*', comment: 'Password reset email' },
            { '/': '/verify-email*', comment: 'Email verification' },
            { '/': '/u/*', comment: 'Public profiles' },
          ],
        },
      ],
    },
  })
}
