import Link from 'next/link'

/** Shared shell for /privacy and /terms (server component, no client JS). */
export default function LegalPage({ title, updated, children }) {
  return (
    <div className="min-h-screen bg-bg">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-[760px] mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" aria-label="StreamLink home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-wordmark.svg" alt="StreamLink" className="h-6 w-auto" />
          </Link>
          <nav className="flex gap-4 text-[13px] font-bold text-gray-500">
            <Link href="/privacy" className="hover:text-gray-900">Privacy</Link>
            <Link href="/terms" className="hover:text-gray-900">Terms</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-[760px] mx-auto px-4 py-10">
        <h1 className="text-[30px] font-extrabold tracking-tight mb-1">{title}</h1>
        <p className="text-[13px] text-gray-400 mb-8">Last updated {updated}</p>
        <div className="space-y-6 text-[14.5px] leading-relaxed text-gray-700 [&_h2]:text-[18px] [&_h2]:font-extrabold [&_h2]:text-gray-900 [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:text-accent [&_a]:font-semibold">
          {children}
        </div>
      </main>
    </div>
  )
}
