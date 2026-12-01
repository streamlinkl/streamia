'use client'
import { useEffect, useState } from 'react'
import { AlertTriangle, Check, EyeOff, ImageOff, ShieldAlert, Trash2 } from 'lucide-react'
import { adminApi } from '@/lib/api-client'
import { Btn, DaysPicker, Empty, Pill, SectionCard, Spinner, Who, ago, inputCls } from './ui'

const SEVERITY = {
  csam_suspect: { tone: 'red', label: 'Child safety' },
  explicit: { tone: 'red', label: 'Explicit' },
  borderline: { tone: 'amber', label: 'Borderline' },
  report: { tone: 'gray', label: 'Report' },
}
const TARGET = {
  post: 'Post', comment: 'Comment', profile: 'Profile', avatar: 'Profile photo', banner: 'Profile banner',
  company_logo: 'Brand logo', company_banner: 'Brand banner', company_update: 'Brand update image',
}

/** One queue for automatic image-scan holds and user reports, plus hidden reviews. */
export default function ModerationPanel({ showToast, openUser, onCounts }) {
  const [status, setStatus] = useState('pending')
  const [source, setSource] = useState('')
  const [data, setData] = useState(null)
  const [loadingMore, setLoadingMore] = useState(false)

  const load = () => {
    setData(null)
    adminApi.moderation({ status, source: source || undefined })
      .then((r) => { setData(r); onCounts?.(r.counts) })
      .catch((e) => { showToast(e.message || 'Failed', 'error'); setData({ items: [], counts: {}, imageScanning: true }) })
  }
  useEffect(() => { load() }, [status, source])

  const more = () => {
    setLoadingMore(true)
    adminApi.moderation({ status, source: source || undefined, cursor: data.nextCursor })
      .then((r) => setData((cur) => ({ ...cur, items: [...cur.items, ...(r.items ?? [])], nextCursor: r.nextCursor })))
      .catch((e) => showToast(e.message || 'Failed', 'error'))
      .finally(() => setLoadingMore(false))
  }

  const counts = data?.counts ?? {}
  return (
    <div className="space-y-6">
      {data && data.imageScanning === false && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-3 text-[12.5px]">
          <ImageOff className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>Automatic image scanning is off — add the AWS Rekognition keys on the API server. Uploads go live without a scan until then; user reports still arrive here.</div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1">
          {[['pending', 'Pending'], ['approved', 'Approved'], ['removed', 'Removed'], ['blocked', 'Blocked']].map(([v, l]) => (
            <button key={v} type="button" onClick={() => setStatus(v)}
              className={`h-8 px-3 rounded-full text-[11.5px] font-bold border ${status === v ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-500 hover:border-gray-400'}`}>{l}</button>
          ))}
        </div>
        <div className="flex gap-1">
          {[['', 'All'], ['scan', 'Image scans'], ['report', 'Reports']].map(([v, l]) => (
            <button key={v} type="button" onClick={() => setSource(v)}
              className={`h-8 px-3 rounded-full text-[11.5px] font-bold border ${source === v ? 'bg-accent text-white border-accent' : 'border-gray-200 text-gray-500 hover:border-gray-400'}`}>{l}</button>
          ))}
        </div>
        <div className="flex gap-1 ml-auto">
          {Object.entries(SEVERITY).map(([k, s]) => counts[k] ? <Pill key={k} tone={s.tone}>{s.label}: {counts[k]}</Pill> : null)}
        </div>
      </div>

      {!data ? <Spinner /> : data.items.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl"><Empty>Nothing {status} here.</Empty></div>
      ) : (
        <div className="space-y-3">
          {data.items.map((it) => <QueueCard key={it.id} it={it} showToast={showToast} openUser={openUser} onResolved={load} />)}
          {data.nextCursor && (
            <div className="text-center">
              <button type="button" onClick={more} disabled={loadingMore} className="text-[12px] font-bold text-accent disabled:opacity-50">{loadingMore ? 'Loading…' : 'Load more'}</button>
            </div>
          )}
        </div>
      )}

      <HiddenReviews showToast={showToast} />
    </div>
  )
}

function QueueCard({ it, showToast, openUser, onResolved }) {
  const sev = SEVERITY[it.severity] ?? { tone: 'gray', label: it.severity }
  const csam = it.severity === 'csam_suspect'
  const [note, setNote] = useState('')
  const [suspend, setSuspend] = useState(csam)
  const [days, setDays] = useState(null)
  const [busy, setBusy] = useState('')
  const [reveal, setReveal] = useState(false)
  const pending = it.status === 'pending'
  const labels = Array.isArray(it.labels) ? [...it.labels].sort((a, b) => b.confidence - a.confidence).slice(0, 6) : []
  const content = it.postContent || it.commentContent

  const act = async (kind) => {
    if (kind === 'remove' && !window.confirm(it.source === 'report' && ['post', 'comment'].includes(it.targetType)
      ? `Delete this ${it.targetType}? This cannot be undone.`
      : 'Remove this item?')) return
    setBusy(kind)
    try {
      if (kind === 'approve') await adminApi.approveItem(it.id, note.trim())
      else await adminApi.removeItem(it.id, { note: note.trim(), suspend: suspend && !csam ? true : false, suspendDays: days })
      showToast(kind === 'approve' ? (it.source === 'report' ? 'Report dismissed' : 'Approved') : 'Removed')
      onResolved()
    } catch (e) {
      showToast(e.message || 'Failed', 'error')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className={`bg-white border rounded-2xl p-4 ${csam ? 'border-red-300' : 'border-gray-200'}`}>
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        <Pill tone={sev.tone}>{csam && <ShieldAlert className="w-3 h-3" />}{sev.label}</Pill>
        <Pill>{TARGET[it.targetType] || it.targetType}</Pill>
        <Pill tone="violet">{it.source === 'scan' ? 'Image scan' : 'User report'}</Pill>
        {!pending && <Pill tone="dark">{it.status}</Pill>}
        <span className="text-[11px] text-gray-400 ml-auto">{ago(it.createdAt)}</span>
      </div>

      {csam && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 rounded-xl px-3 py-2.5 text-[12px] mb-3">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>
            Possible child-safety violation (sexual content with a face estimated under 18). The file was deleted and the uploader suspended automatically.
            <b> Confirm</b> keeps the suspension; <b>False positive</b> closes it (lift the suspension on the user page).
            Follow the reporting policy — report to NCMEC (US) / NCA-CEOP (UK) where required.
          </div>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
        <div className="space-y-1.5 min-w-0 text-[12.5px]">
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-gray-400 w-16 flex-shrink-0">Owner</span>
            {it.owner?.id ? <Who profile={it.owner} sub={it.owner.email} onClick={() => openUser(it.owner.id)} size={24} /> : <span className="text-gray-400">—</span>}
            {it.owner?.suspendedAt && <Pill tone="amber">suspended</Pill>}
          </div>
          {it.source === 'report' && (
            <div className="flex items-start gap-2">
              <span className="text-[11px] text-gray-400 w-16 flex-shrink-0 pt-0.5">Reported</span>
              <div className="min-w-0">
                <span className="font-bold capitalize">{it.reason}</span>
                {it.reporter?.id && <> by <button type="button" onClick={() => openUser(it.reporter.id)} className="font-bold hover:underline">@{it.reporter.handle}</button></>}
                {it.details && <div className="text-gray-500 whitespace-pre-wrap">“{it.details}”</div>}
              </div>
            </div>
          )}
          {it.source === 'scan' && it.details && <div className="text-gray-500">{it.details}</div>}
          {content && <div className="bg-gray-50 rounded-lg px-3 py-2 text-gray-700 whitespace-pre-wrap line-clamp-4">{content}</div>}
          {it.source === 'report' && ['post', 'comment'].includes(it.targetType) && !content && (
            <div className="text-[11.5px] text-gray-400">The reported {it.targetType} no longer exists.</div>
          )}
          {labels.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {labels.map((l) => <Pill key={`${l.name}-${l.parent}`} tone={l.confidence >= 80 ? 'red' : 'amber'}>{l.name} {Math.round(l.confidence)}%</Pill>)}
            </div>
          )}
          {it.resolutionNote && <div className="text-[11.5px] text-gray-500">Note: {it.resolutionNote}</div>}
        </div>

        {it.mediaUrl && it.source === 'scan' && (
          <button type="button" onClick={() => setReveal((v) => !v)} className="relative w-40 h-40 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0" title={reveal ? 'Hide' : 'Click to reveal'}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.mediaUrl} alt="" className={`w-full h-full object-cover transition ${reveal ? '' : 'blur-xl scale-110'}`} />
            {!reveal && <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-white bg-black/30"><EyeOff className="w-4 h-4 mr-1" />Reveal</span>}
          </button>
        )}
      </div>

      {pending && (
        <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Note (optional, logged)" className={inputCls} />
          {!csam && it.owner?.id && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-[12px] font-bold text-gray-600">
                <input type="checkbox" checked={suspend} onChange={(e) => setSuspend(e.target.checked)} /> Also suspend the owner on remove
              </label>
              {suspend && <DaysPicker value={days} onChange={setDays} presets={[1, 7, 30]} allowIndefinite />}
            </div>
          )}
          <div className="flex gap-2">
            <Btn tone="good" loading={busy === 'approve'} onClick={() => act('approve')}>
              <Check className="w-3.5 h-3.5" />
              {csam ? 'False positive' : it.source === 'report' ? 'Keep content (dismiss)' : 'Approve — publish image'}
            </Btn>
            <Btn tone="danger" loading={busy === 'remove'} onClick={() => act('remove')}>
              <Trash2 className="w-3.5 h-3.5" />
              {csam ? 'Confirm' : it.source === 'report' && ['post', 'comment'].includes(it.targetType) ? `Delete ${it.targetType}` : 'Remove'}
            </Btn>
          </div>
        </div>
      )}
    </div>
  )
}

function HiddenReviews({ showToast }) {
  const [flagged, setFlagged] = useState(null)
  const load = () => adminApi.flaggedReviews().then(setFlagged).catch((e) => { showToast(e.message || 'Failed', 'error'); setFlagged([]) })
  useEffect(() => { load() }, [])

  const unhide = async (kind, id) => {
    try {
      const fn = kind === 'platform' ? adminApi.hidePlatformReview : adminApi.hideCompanyReview
      await fn(id, false)
      showToast('Restored')
      load()
    } catch (e) { showToast(e.message || 'Failed', 'error') }
  }

  return (
    <SectionCard title="Hidden reviews" hint="Click Restore to bring a review back">
      {!flagged ? <Spinner /> : flagged.length === 0 ? (
        <div className="text-center py-10 text-sm text-gray-400">
          <EyeOff className="w-5 h-5 text-gray-300 mx-auto mb-2" strokeWidth={1.5} />
          No hidden reviews right now.
        </div>
      ) : flagged.map((r) => (
        <div key={`${r.kind}-${r.id}`} className="px-5 py-4 border-b border-gray-50 last:border-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10.5px] font-extrabold bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{r.kind.toUpperCase()}</span>
                <span className="text-[11.5px] font-bold text-amber-500">★ {r.rating}</span>
                <span className="text-[11px] text-gray-400">· {ago(r.createdAt)}</span>
              </div>
              {r.content && <p className="text-[13px] text-gray-700 whitespace-pre-wrap">{r.content}</p>}
            </div>
            <button type="button" onClick={() => unhide(r.kind, r.id)}
              className="flex-shrink-0 px-3 py-1 text-[11px] font-bold text-accent border border-accent rounded-full hover:bg-accent hover:text-white transition">
              Restore
            </button>
          </div>
        </div>
      ))}
    </SectionCard>
  )
}
