'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2, Plus, X } from 'lucide-react'
import { offerApi } from '@/lib/api-client'
import { fetchMyCompanies } from '@/lib/my-companies'
import { OFFER_PERIODS, OFFER_TYPES } from '@/lib/offers'
import { useAppStore, useAuthStore } from '@/lib/store'

/** Brand → creator: send a private offer from one of the viewer's company pages. */
export default function SendOfferModal({ creator, onClose }) {
  const { user } = useAuthStore()
  const { showToast } = useAppStore()
  const [companies, setCompanies] = useState(null)
  const [form, setForm] = useState({
    companyId: '', offerType: OFFER_TYPES[0], title: '', description: '', amount: '', period: OFFER_PERIODS[0],
    perks: [], perkInput: '', deadline: '',
  })
  const [sending, setSending] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  useEffect(() => {
    fetchMyCompanies(user?.id)
      .then((mine) => {
        setCompanies(mine)
        if (mine[0]) setForm((f) => ({ ...f, companyId: mine[0].id }))
      })
      .catch((e) => { setCompanies([]); showToast(e.message || 'Could not load your company pages', 'error') })
  }, [user?.id])

  const addPerk = () => {
    if (!form.perkInput.trim() || form.perks.length >= 10) return
    setForm((f) => ({ ...f, perks: [...f.perks, f.perkInput.trim()], perkInput: '' }))
  }

  const send = async (e) => {
    e.preventDefault()
    setSending(true)
    try {
      await offerApi.create({
        companyId: form.companyId,
        creatorId: creator.id,
        offerType: form.offerType,
        title: form.title.trim(),
        description: form.description.trim() || null,
        amount: form.amount ? Number(form.amount) : null,
        period: form.amount ? form.period : null,
        perks: form.perks,
        deadline: form.deadline || null,
      })
      showToast(`Offer sent to ${creator.displayName}`)
      onClose()
    } catch (err) {
      showToast(err.message || 'Could not send the offer', 'error')
    } finally {
      setSending(false)
    }
  }

  const today = new Date().toISOString().slice(0, 10)
  const input = 'w-full h-10 bg-bg border border-gray-200 rounded-lg px-3 text-sm outline-none focus:border-accent'

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="text-[15px] font-extrabold">Send an offer to {creator.displayName}</h3>
          <button onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-700"><X className="w-4 h-4" strokeWidth={2.5} /></button>
        </div>
        {companies === null ? (
          <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 text-accent animate-spin" /></div>
        ) : companies.length === 0 ? (
          <div className="p-8 text-center">
            <div className="font-bold text-gray-700 mb-1">You need a company page first</div>
            <p className="text-sm text-gray-400 mb-4">Offers are sent on behalf of a brand page.</p>
            <Link href="/companies" className="px-5 py-2 btn-gradient text-white font-bold text-[13px] rounded-full inline-flex">Create a company page</Link>
          </div>
        ) : (
          <form onSubmit={send} className="p-5 space-y-3">
            {companies.length > 1 && (
              <Field label="From">
                <select value={form.companyId} onChange={set('companyId')} className={input}>
                  {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Offer type">
                <select value={form.offerType} onChange={set('offerType')} className={input}>
                  {OFFER_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Reply by (optional)">
                <input type="date" min={today} value={form.deadline} onChange={set('deadline')} className={input} />
              </Field>
            </div>
            <Field label="Title *">
              <input required maxLength={140} value={form.title} onChange={set('title')} placeholder="e.g. Creator Series — 4 sponsored streams" className={input} />
            </Field>
            <Field label="Details">
              <textarea rows={4} maxLength={4000} value={form.description} onChange={set('description')}
                placeholder="What you'd like them to do, timeline, creative freedom…"
                className="w-full bg-bg border border-gray-200 rounded-lg p-3 text-sm outline-none focus:border-accent resize-none" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Budget ($)">
                <input type="number" min={0} value={form.amount} onChange={set('amount')} placeholder="Leave empty to negotiate" className={input} />
              </Field>
              <Field label="Per">
                <select value={form.period} onChange={set('period')} disabled={!form.amount} className={`${input} disabled:opacity-50`}>
                  {OFFER_PERIODS.map((p) => <option key={p}>{p}</option>)}
                </select>
              </Field>
            </div>
            <Field label="What's included">
              <div className="flex gap-2">
                <input value={form.perkInput} onChange={set('perkInput')} maxLength={120} placeholder="e.g. Free product shipment"
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addPerk())} className={input} />
                <button type="button" onClick={addPerk} className="px-3 h-10 border border-gray-200 rounded-lg text-gray-600 hover:border-gray-400" aria-label="Add perk">
                  <Plus className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </div>
              {form.perks.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {form.perks.map((p, i) => (
                    <span key={i} className="inline-flex items-center gap-1 text-[11.5px] font-bold text-accent bg-accent-lt px-2.5 py-1 rounded-full">
                      {p}
                      <button type="button" onClick={() => setForm((f) => ({ ...f, perks: f.perks.filter((_, x) => x !== i) }))} aria-label={`Remove ${p}`}>
                        <X className="w-3 h-3" strokeWidth={2.5} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </Field>
            <p className="text-[11.5px] text-gray-400">The creator can accept or decline. Payment for the deal is arranged between you directly.</p>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose} className="px-4 h-10 border border-gray-200 rounded-full text-[13px] font-bold text-gray-500 hover:border-gray-400">Cancel</button>
              <button type="submit" disabled={sending || !form.title.trim()}
                className="px-5 h-10 btn-gradient text-white rounded-full text-[13px] font-bold inline-flex items-center gap-2 disabled:opacity-50">
                {sending && <Loader2 className="w-4 h-4 animate-spin" />} Send offer
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-[12px] font-bold text-gray-500 mb-1.5">{label}</span>
      {children}
    </label>
  )
}
