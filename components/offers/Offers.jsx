'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Building2, Check, Clock, Gift, Loader2, MessageSquare } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { offerApi } from '@/lib/api-client'
import { STATUS_META, deadlineLabel, formatAmount, offerStatus } from '@/lib/offers'
import { useAppStore, useAuthStore } from '@/lib/store'
import PremiumBadge from '@/components/PremiumBadge'

// Creators see what brands sent them; brands see what they sent.
const CREATOR_TABS = [
  { key: 'New', status: 'pending' },
  { key: 'Active', status: 'accepted' },
  { key: 'Completed', status: 'completed' },
  { key: 'Declined', status: 'declined,withdrawn' },
]
const BRAND_TABS = [
  { key: 'Pending', status: 'pending' },
  { key: 'Active', status: 'accepted' },
  { key: 'Completed', status: 'completed' },
  { key: 'Closed', status: 'declined,withdrawn' },
]

export default function OffersPage() {
  const { user } = useAuthStore()
  const isBrand = user?.role === 'company' || user?.role === 'admin'
  const box = isBrand ? 'sent' : 'received'
  const tabs = isBrand ? BRAND_TABS : CREATOR_TABS
  const [tab, setTab] = useState(tabs[0])
  const [selectedId, setSelectedId] = useState(null)

  const summary = useSWR(user ? ['offers-summary', box] : null, () => offerApi.summary())
  const list = useSWR(user ? ['offers', box, tab.status] : null, () => offerApi.list({ box, status: tab.status, limit: 50 }))
  const items = list.data?.items ?? null
  const selected = items?.find((o) => o.id === selectedId) ?? items?.[0] ?? null

  useEffect(() => { setSelectedId(null) }, [tab.key])

  const refresh = () => Promise.all([list.mutate(), summary.mutate()])
  const s = summary.data?.[box]
  const stats = isBrand
    ? [
        { label: 'Pending', value: s?.pending ?? '—', color: 'text-amber-500' },
        { label: 'Active deals', value: s?.accepted ?? '—', color: 'text-green-500' },
        { label: 'Completed', value: s?.completed ?? '—', color: 'text-blue-500' },
        { label: 'Declined', value: s?.declined ?? '—', color: 'text-gray-500' },
      ]
    : [
        { label: 'New offers', value: s?.pending ?? '—', color: 'text-accent' },
        { label: 'Active deals', value: s?.accepted ?? '—', color: 'text-green-500' },
        { label: 'Completed', value: s?.completed ?? '—', color: 'text-blue-500' },
        { label: 'Total earned', value: s ? formatAmount(s.completedAmount) : '—', color: 'text-amber-500' },
      ]

  return (
    <div className="max-w-[1100px] mx-auto px-4 py-5 space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((x) => (
          <div key={x.label} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm text-center">
            <div className={`text-[22px] font-extrabold ${x.color}`}>{x.value}</div>
            <div className="text-[11px] text-gray-400 font-semibold">{x.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100 px-3 overflow-x-auto">
          {tabs.map((t) => (
            <button key={t.key} onClick={() => setTab(t)}
              className={`relative px-5 py-3.5 text-[13px] font-bold transition whitespace-nowrap ${tab.key === t.key ? 'text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}>
              {t.key}
              {tab.key === t.key && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-900 rounded" />}
            </button>
          ))}
        </div>

        {list.error ? (
          <div className="p-12 text-center text-sm text-gray-400">Could not load offers. <button onClick={() => list.mutate()} className="text-accent font-bold">Retry</button></div>
        ) : !items ? (
          <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 text-accent animate-spin" /></div>
        ) : items.length === 0 ? (
          <EmptyState isBrand={isBrand} tab={tab.key} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[340px_1fr]">
            <div className="md:border-r border-gray-100 divide-y divide-gray-50">
              {items.map((o) => (
                <button key={o.id} onClick={() => setSelectedId(o.id)}
                  className={`w-full text-left p-4 hover:bg-gray-50 transition ${selected?.id === o.id ? 'bg-accent-lt border-l-[3px] border-l-accent' : ''}`}>
                  <div className="flex items-start gap-3">
                    <Party offer={o} isBrand={isBrand} size="w-9 h-9" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-extrabold truncate">{isBrand ? o.creator.displayName : o.company.name}</div>
                      <div className="text-[12px] text-gray-500 truncate mb-1">{o.title}</div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-bold text-accent">{formatAmount(o.amount, o.currency)} {o.amount != null && o.period && <span className="text-gray-400 font-normal">{o.period}</span>}</span>
                        <StatusPill offer={o} />
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            {selected && <OfferDetail key={selected.id} offer={selected} isBrand={isBrand} onChanged={refresh} />}
          </div>
        )}
      </div>
    </div>
  )
}

function Party({ offer, isBrand, size }) {
  const img = isBrand ? offer.creator.avatarUrl : offer.company.logoUrl
  const name = isBrand ? offer.creator.displayName : offer.company.name
  return (
    <div className={`${size} ${isBrand ? 'rounded-full bg-graduate-radial' : 'rounded-lg bg-accent-lt'} flex items-center justify-center overflow-hidden flex-shrink-0 text-white font-bold text-[11px]`}>
      {img
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={img} alt="" className="w-full h-full object-cover" />
        : isBrand ? (name || '??').slice(0, 2).toUpperCase() : <Building2 className="w-4 h-4 text-accent-dk" strokeWidth={2} />}
    </div>
  )
}

function StatusPill({ offer }) {
  const meta = STATUS_META[offerStatus(offer)]
  return <span className={`text-[10.5px] font-extrabold px-2 py-0.5 rounded-full ${meta.cls}`}>{meta.label}</span>
}

function OfferDetail({ offer, isBrand, onChanged }) {
  const { showToast } = useAppStore()
  const [busy, setBusy] = useState(null)
  const [responding, setResponding] = useState(null) // 'accept' | 'decline'
  const [message, setMessage] = useState('')
  const status = offerStatus(offer)
  const due = offer.status === 'pending' ? deadlineLabel(offer.deadline) : null
  const counterpartId = isBrand ? offer.creator.id : offer.company.ownerId

  const act = async (action, fn) => {
    setBusy(action)
    try {
      await fn()
      showToast({ accept: 'Offer accepted', decline: 'Offer declined', withdraw: 'Offer withdrawn', complete: 'Marked as completed' }[action])
      setResponding(null); setMessage('')
      await onChanged()
    } catch (e) {
      showToast(e.message || 'Something went wrong', 'error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="p-6">
      <div className="h-20 rounded-xl bg-streamlink mb-5 flex items-center px-5 gap-4">
        <Party offer={offer} isBrand={isBrand} size="w-11 h-11" />
        <div className="min-w-0">
          <div className="text-white font-extrabold text-[17px] flex items-center gap-1.5 truncate">
            {isBrand ? offer.creator.displayName : offer.company.name}
            {(isBrand ? offer.creator.isVerified : offer.company.isVerified) && <PremiumBadge size={14} />}
          </div>
          <div className="text-white/75 text-[12px]">{offer.offerType}</div>
        </div>
        <div className="ml-auto text-right flex-shrink-0">
          <div className="text-white font-extrabold text-[20px]">{formatAmount(offer.amount, offer.currency)}</div>
          {offer.amount != null && offer.period && <div className="text-white/75 text-[12px]">{offer.period}</div>}
        </div>
      </div>

      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <StatusPill offer={offer} />
        {due && <span className="inline-flex items-center gap-1 text-[12px] bg-orange-50 text-orange-600 font-bold px-3 py-1 rounded-full"><Clock className="w-3 h-3" strokeWidth={2.5} /> {due}</span>}
        <span className="text-[11.5px] text-gray-400">Sent {formatDistanceToNow(new Date(offer.createdAt), { addSuffix: true })}</span>
      </div>

      <h2 className="text-[17px] font-extrabold mb-2">{offer.title}</h2>
      {offer.description && <p className="text-[13.5px] text-gray-600 leading-relaxed mb-5 whitespace-pre-wrap">{offer.description}</p>}

      {offer.perks?.length > 0 && (
        <div className="mb-5">
          <div className="text-[12px] font-extrabold text-gray-500 uppercase tracking-wider mb-2">What's included</div>
          <div className="grid sm:grid-cols-2 gap-2">
            {offer.perks.map((p, i) => (
              <div key={i} className="flex items-center gap-2 text-[13px] text-gray-700 bg-gray-50 rounded-lg px-3 py-2">
                <Check className="w-3.5 h-3.5 text-accent flex-shrink-0" strokeWidth={3} /> {p}
              </div>
            ))}
          </div>
        </div>
      )}

      {offer.responseMessage && (
        <div className="mb-5 bg-gray-50 rounded-xl p-3">
          <div className="text-[11.5px] font-extrabold text-gray-500 mb-1">{isBrand ? `${offer.creator.displayName} replied` : 'Your reply'}</div>
          <p className="text-[13px] text-gray-700 whitespace-pre-wrap">{offer.responseMessage}</p>
        </div>
      )}

      {responding ? (
        <div className="pt-4 border-t border-gray-100 space-y-3">
          <textarea rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder={responding === 'accept' ? `Add a note for ${offer.company.name} (optional)` : 'Let them know why (optional)'}
            className="w-full bg-bg border border-gray-200 rounded-xl p-3 text-[13px] outline-none focus:border-accent resize-none" />
          <div className="flex gap-2">
            <button disabled={Boolean(busy)} onClick={() => act(responding, () => (responding === 'accept' ? offerApi.accept(offer.id, message) : offerApi.decline(offer.id, message)))}
              className={`px-6 h-10 rounded-full text-[13.5px] font-bold inline-flex items-center gap-2 disabled:opacity-60 ${responding === 'accept' ? 'btn-gradient text-white' : 'bg-gray-900 text-white'}`}>
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} {responding === 'accept' ? 'Accept offer' : 'Decline offer'}
            </button>
            <button onClick={() => setResponding(null)} className="px-5 h-10 border border-gray-200 rounded-full text-[13px] font-bold text-gray-500 hover:border-gray-400">Back</button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2 pt-4 border-t border-gray-100 flex-wrap">
          {!isBrand && status === 'pending' && (
            <>
              <button onClick={() => setResponding('accept')} className="px-6 h-10 btn-gradient text-white font-bold rounded-full text-[13.5px]">Accept</button>
              <button onClick={() => setResponding('decline')} className="px-5 h-10 border border-gray-200 text-gray-500 font-bold rounded-full text-[13px] hover:border-gray-400">Decline</button>
            </>
          )}
          {isBrand && offer.status === 'accepted' && (
            <button disabled={Boolean(busy)} onClick={() => act('complete', () => offerApi.complete(offer.id))}
              className="px-5 h-10 btn-gradient text-white font-bold rounded-full text-[13px] inline-flex items-center gap-2 disabled:opacity-60">
              {busy === 'complete' && <Loader2 className="w-4 h-4 animate-spin" />} Mark completed
            </button>
          )}
          {isBrand && (offer.status === 'pending' || offer.status === 'accepted') && (
            <button disabled={Boolean(busy)}
              onClick={() => window.confirm('Withdraw this offer? The creator will be notified.') && act('withdraw', () => offerApi.withdraw(offer.id))}
              className="px-5 h-10 border border-gray-200 text-gray-500 font-bold rounded-full text-[13px] hover:border-gray-400 inline-flex items-center gap-2 disabled:opacity-60">
              {busy === 'withdraw' && <Loader2 className="w-4 h-4 animate-spin" />} Withdraw
            </button>
          )}
          {counterpartId && (
            <Link href={`/messages?with=${counterpartId}`}
              className="px-5 h-10 border border-gray-200 text-gray-600 font-bold rounded-full text-[13px] hover:border-gray-400 inline-flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" strokeWidth={2.5} /> Message
            </Link>
          )}
        </div>
      )}
    </div>
  )
}

function EmptyState({ isBrand, tab }) {
  return (
    <div className="p-16 text-center">
      <Gift className="w-8 h-8 text-gray-300 mx-auto mb-3" strokeWidth={1.75} />
      <div className="font-bold text-gray-600 mb-1">
        {isBrand
          ? tab === 'Pending' ? 'No pending offers' : `No ${tab.toLowerCase()} offers`
          : tab === 'New' ? 'No new offers yet' : `No ${tab.toLowerCase()} offers`}
      </div>
      <div className="text-sm text-gray-400">
        {isBrand
          ? <>Open a creator&apos;s profile and tap <b>Send offer</b> to propose a deal.</>
          : 'When a brand sends you an offer it shows up here.'}
      </div>
      {isBrand && <Link href="/network" className="inline-flex mt-4 px-5 py-2 btn-gradient text-white font-bold text-[13px] rounded-full">Find creators</Link>}
    </div>
  )
}
