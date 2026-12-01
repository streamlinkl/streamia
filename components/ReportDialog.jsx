'use client'
// Report a post, comment or profile. Lands in the admin moderation queue.
import { useEffect, useState } from 'react'
import { Flag, Loader2, X } from 'lucide-react'
import { REPORT_REASONS, reportApi } from '@/lib/reports'
import { useAppStore } from '@/lib/store'

const NOUN = { post: 'post', comment: 'comment', profile: 'profile' }

export default function ReportDialog({ targetType, targetId, onClose }) {
  const { showToast } = useAppStore()
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = async () => {
    if (!reason || sending) return
    setSending(true)
    try {
      await reportApi.create({ targetType, targetId, reason, details: details.trim() })
      showToast('Thanks — our team will review it.')
      onClose()
    } catch (err) {
      showToast(err.code === 'ALREADY_REPORTED' ? 'You already reported this' : err.message || 'Could not send the report', 'error')
      if (err.code === 'ALREADY_REPORTED') onClose()
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div role="dialog" aria-modal="true" aria-labelledby="report-title" onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 id="report-title" className="inline-flex items-center gap-2 text-[16px] font-extrabold">
            <Flag className="w-4 h-4 text-red-500" strokeWidth={2.5} /> Report {NOUN[targetType] || 'content'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-5 py-4 space-y-2">
          <p className="text-[13px] text-gray-500 mb-1">Why are you reporting this? Your report is anonymous.</p>
          {REPORT_REASONS.map((r) => (
            <label key={r.value} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border cursor-pointer transition
              ${reason === r.value ? 'border-accent bg-accent-lt' : 'border-gray-200 hover:bg-gray-50'}`}>
              <input type="radio" name="report-reason" value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)} className="accent-[#E8347A]" />
              <span className="text-[14px] font-semibold text-gray-800">{r.label}</span>
            </label>
          ))}
          <textarea value={details} onChange={(e) => setDetails(e.target.value.slice(0, 500))} rows={3}
            placeholder="Anything else we should know? (optional)"
            className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-xl text-[14px] outline-none focus:border-accent resize-none" />
        </div>
        <div className="flex justify-end gap-2 px-5 py-4 border-t border-gray-100">
          <button type="button" onClick={onClose} className="h-10 px-4 rounded-full text-[13.5px] font-bold text-gray-600 hover:bg-gray-100">Cancel</button>
          <button type="button" onClick={submit} disabled={!reason || sending}
            className="h-10 px-5 rounded-full bg-gray-900 text-white text-[13.5px] font-bold inline-flex items-center gap-2 disabled:opacity-50">
            {sending && <Loader2 className="w-4 h-4 animate-spin" />} Send report
          </button>
        </div>
      </div>
    </div>
  )
}
