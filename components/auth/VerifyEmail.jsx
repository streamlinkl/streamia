'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from '@/lib/router-shim'
import { authApi } from '@/lib/api-client'

// Target of the verification email link (/verify-email?token=…). The API sends
// people here; the page had never existed, so those links were a 404.
export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const [state, setState] = useState(token ? 'loading' : 'missing') // loading | done | error | missing
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!token) return
    authApi.verifyEmail(token)
      .then(() => setState('done'))
      .catch(() => { setState('error'); setMessage('This link is invalid or has expired.') })
  }, [token])

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm w-full max-w-sm p-8 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-wordmark.svg" alt="StreamLink" className="h-7 w-auto mx-auto mb-6" />
        {state === 'loading' && (
          <>
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm text-gray-400">Verifying your email…</p>
          </>
        )}
        {state === 'done' && (
          <>
            <h1 className="text-xl font-extrabold mb-1">Email verified</h1>
            <p className="text-sm text-gray-400 mb-6">Thanks — your email address is confirmed.</p>
            <Link href="/feed" className="inline-flex px-6 py-2.5 btn-gradient text-white font-bold rounded-full text-[14px]">Continue</Link>
          </>
        )}
        {(state === 'error' || state === 'missing') && (
          <>
            <h1 className="text-xl font-extrabold mb-1">Link not valid</h1>
            <p className="text-sm text-gray-400 mb-6">{state === 'missing' ? 'Use the link from your email.' : message}</p>
            <Link href="/login" className="inline-flex px-6 py-2.5 btn-gradient text-white font-bold rounded-full text-[14px]">Go to sign in</Link>
          </>
        )}
      </div>
    </div>
  )
}
