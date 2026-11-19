import { Suspense } from 'react'
import Component from '@/components/auth/VerifyEmail'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Verify email' }

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Component />
    </Suspense>
  )
}
