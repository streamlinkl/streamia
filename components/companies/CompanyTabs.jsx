'use client'
import { useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Briefcase, Image as ImageIcon, Loader2, Megaphone, Trash2, X } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { companyApi, jobApi, uploadFile } from '@/lib/api-client'
import { useAppStore } from '@/lib/store'

const DEAL_LABELS = { 'per-stream': 'Per stream', monthly: 'Monthly retainer', revenue: 'Revenue share', 'one-off': 'One-off' }
const pay = (j) => (j.payMin ? `$${j.payMin}${j.payMax && j.payMax !== j.payMin ? `–${j.payMax}` : ''}` : 'Negotiable')

/** Company page → Open Deals: the brand's live job listings. */
export function OpenDealsTab({ company }) {
  const { data, error, mutate } = useSWR(['company-deals', company.id], () => jobApi.list({ companyId: company.id, limit: 50 }))
  const jobs = data?.items ?? null
  if (error) return <div className="text-center py-8 text-[13px] text-gray-400">Could not load deals. <button onClick={() => mutate()} className="text-accent font-bold">Retry</button></div>
  if (!jobs) return <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 text-accent animate-spin" /></div>
  if (jobs.length === 0) return <div className="text-center py-8 text-[13px] text-gray-400">No open deals listed yet.</div>
  return (
    <div className="space-y-2">
      {jobs.map((j) => (
        <Link key={j.id} href="/jobs" className="flex items-center gap-3 p-4 border border-gray-200 rounded-xl hover:border-accent hover:bg-accent-lt transition">
          <div className="w-9 h-9 rounded-lg bg-accent-lt text-accent-dk flex items-center justify-center flex-shrink-0">
            <Briefcase className="w-4 h-4" strokeWidth={2.25} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13.5px] font-bold truncate">{j.title}</div>
            <div className="text-[11.5px] text-gray-400 truncate">
              {[j.category, j.platform, j.dealType && DEAL_LABELS[j.dealType]].filter(Boolean).join(' · ') || 'Open role'}
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <div className="text-[13px] font-extrabold">{pay(j)}</div>
            <div className="text-[11px] text-gray-400">{formatDistanceToNow(new Date(j.createdAt), { addSuffix: true })}</div>
          </div>
        </Link>
      ))}
    </div>
  )
}

/** Company page → Updates: announcements the brand posts on its page. */
export function UpdatesTab({ company, canEdit }) {
  const { showToast } = useAppStore()
  const { data, error, mutate } = useSWR(['company-updates', company.id], () => companyApi.updates(company.id, undefined, 50))
  const [content, setContent] = useState('')
  const [mediaUrl, setMediaUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [posting, setPosting] = useState(false)
  const items = data?.items ?? null

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try { setMediaUrl(await uploadFile({ file, kind: 'post' })) } catch (err) { showToast(err.message || 'Upload failed', 'error') }
    setUploading(false)
  }

  const post = async () => {
    if (!content.trim()) return
    setPosting(true)
    try {
      const created = await companyApi.postUpdate(company.id, { content: content.trim(), mediaUrl: mediaUrl || null })
      setContent(''); setMediaUrl('')
      await mutate()
      showToast(created?.moderation?.status === 'pending' ? 'Update posted — the image is being reviewed and will appear once approved.' : 'Update posted')
    } catch (err) {
      showToast(err.message || 'Could not post the update', 'error')
    }
    setPosting(false)
  }

  const remove = async (u) => {
    if (!window.confirm('Delete this update?')) return
    try {
      await companyApi.deleteUpdate(company.id, u.id)
      await mutate()
    } catch (err) {
      showToast(err.message || 'Could not delete', 'error')
    }
  }

  return (
    <div className="space-y-3">
      {canEdit && (
        <div className="border border-gray-200 rounded-xl p-3">
          <textarea rows={2} maxLength={2000} value={content} onChange={(e) => setContent(e.target.value)}
            placeholder={`Share news from ${company.name}…`}
            className="w-full bg-bg border border-gray-200 rounded-lg p-3 text-[13px] outline-none focus:border-accent resize-none" />
          {mediaUrl && (
            <div className="relative inline-block mt-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl} alt="" className="max-h-40 rounded-lg border border-gray-200" />
              <button onClick={() => setMediaUrl('')} aria-label="Remove image"
                className="absolute top-1 right-1 w-6 h-6 bg-black/60 text-white rounded-full flex items-center justify-center"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}
          <div className="flex items-center justify-between mt-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11.5px] text-gray-500 hover:text-accent font-semibold rounded-full hover:bg-accent-lt cursor-pointer">
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageIcon className="w-3.5 h-3.5" strokeWidth={2.25} />} Add image
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={onFile} disabled={uploading} />
            </label>
            <button onClick={post} disabled={!content.trim() || posting}
              className="px-5 py-1.5 btn-gradient text-white text-[13px] font-bold rounded-full disabled:opacity-50 inline-flex items-center gap-2">
              {posting && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Post update
            </button>
          </div>
        </div>
      )}
      {error ? (
        <div className="text-center py-8 text-[13px] text-gray-400">Could not load updates. <button onClick={() => mutate()} className="text-accent font-bold">Retry</button></div>
      ) : !items ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 text-accent animate-spin" /></div>
      ) : items.length === 0 ? (
        <div className="text-center py-8">
          <Megaphone className="w-7 h-7 text-gray-300 mx-auto mb-2" strokeWidth={1.75} />
          <div className="text-[13px] text-gray-400">No updates yet.</div>
        </div>
      ) : (
        items.map((u) => (
          <div key={u.id} className="border border-gray-200 rounded-xl p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[13.5px] text-gray-700 leading-relaxed whitespace-pre-wrap flex-1">{u.content}</p>
              {canEdit && (
                <button onClick={() => remove(u)} aria-label="Delete update" className="text-gray-300 hover:text-red-500 transition">
                  <Trash2 className="w-4 h-4" strokeWidth={2.25} />
                </button>
              )}
            </div>
            {u.mediaUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={u.mediaUrl} alt="" className="mt-3 max-h-72 rounded-lg border border-gray-100" />
            )}
            <div className="text-[11px] text-gray-400 mt-2">{formatDistanceToNow(new Date(u.createdAt), { addSuffix: true })}</div>
          </div>
        ))
      )}
    </div>
  )
}
