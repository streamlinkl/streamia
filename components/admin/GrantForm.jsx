'use client'
import { useEffect, useRef, useState } from 'react'
import { Gift, Search, X } from 'lucide-react'
import { adminApi, planApi } from '@/lib/api-client'
import { Avatar, Btn, DaysPicker, Field, inputCls } from './ui'

/**
 * "Give access": a plan or profile-viewer access for X days, to picked users or
 * every brand account. `presetUsers` = [{ id, displayName, handle, avatarUrl }].
 */
export default function GrantForm({ showToast, presetUsers = [], presetKind = 'plan', onDone }) {
  const [targets, setTargets] = useState(presetUsers)
  const [audience, setAudience] = useState('users') // 'users' | 'all_brands'
  const [brandsCount, setBrandsCount] = useState(null)
  const [kind, setKind] = useState(presetKind)
  const [plans, setPlans] = useState([])
  const [plan, setPlan] = useState('')
  const [days, setDays] = useState(30)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    // Public plan list (support staff can't read the billing-only admin plan editor).
    planApi.list()
      .then((r) => {
        const items = (r.items ?? []).filter((p) => p.key !== 'free')
        setPlans(items)
        setPlan((cur) => cur || items[0]?.key || '')
      })
      .catch(() => setPlans([]))
    adminApi.brandsCount().then((r) => setBrandsCount(r.count)).catch(() => setBrandsCount(null))
  }, [])

  const names = Object.fromEntries(targets.map((t) => [t.id, t.displayName || t.handle || t.id]))
  const canSubmit = (audience === 'all_brands' || targets.length > 0) && Number(days) >= 1 && reason.trim().length >= 3 && (kind !== 'plan' || plan)

  const submit = async () => {
    if (audience === 'all_brands' && !window.confirm(`Give this to all ${brandsCount ?? ''} brand accounts?`)) return
    setSaving(true)
    setResult(null)
    try {
      const body = {
        ...(audience === 'all_brands' ? { audience: 'all_brands' } : { userIds: targets.map((t) => t.id) }),
        kind,
        ...(kind === 'plan' ? { plan } : {}),
        days: Number(days),
        reason: reason.trim(),
      }
      const r = await adminApi.createGrant(body)
      setResult(r)
      showToast(`Granted to ${r.granted}${r.skipped ? ` · ${r.skipped} skipped` : ''}`)
      if (r.granted > 0) onDone?.(r)
    } catch (e) {
      showToast(e.message || 'Could not grant', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <Field label="Who">
        <div className="flex gap-1.5 mb-2">
          {[['users', 'Selected users'], ['all_brands', `All brand accounts${brandsCount != null ? ` (${brandsCount})` : ''}`]].map(([v, l]) => (
            <button key={v} type="button" onClick={() => setAudience(v)}
              className={`h-8 px-3 rounded-full text-[11.5px] font-bold border transition ${audience === v ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600 hover:border-gray-400'}`}>
              {l}
            </button>
          ))}
        </div>
        {audience === 'users' && <UserPicker targets={targets} setTargets={setTargets} />}
      </Field>

      <Field label="What">
        <div className="flex gap-1.5">
          {[['plan', 'Plan'], ['profile_views', 'Profile-viewer access']].map(([v, l]) => (
            <button key={v} type="button" onClick={() => setKind(v)}
              className={`h-8 px-3 rounded-full text-[11.5px] font-bold border transition ${kind === v ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600 hover:border-gray-400'}`}>
              {l}
            </button>
          ))}
        </div>
        {kind === 'plan' && (
          <select value={plan} onChange={(e) => setPlan(e.target.value)} className={`${inputCls} mt-2`}>
            {plans.map((p) => <option key={p.key} value={p.key}>{p.name} ({p.key} · {p.audience})</option>)}
          </select>
        )}
        {kind === 'profile_views' && <div className="text-[11.5px] text-gray-400 mt-1.5">Unlocks “who viewed my profile” without a plan.</div>}
      </Field>

      <Field label="For how long" hint="Ends automatically — the user goes back to free. Someone already paying for a plan is skipped.">
        <DaysPicker value={days} onChange={setDays} />
      </Field>

      <Field label="Reason (logged)">
        <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="e.g. 2 months free for launch partners" className={inputCls} />
      </Field>

      <Btn tone="dark" onClick={submit} loading={saving} disabled={!canSubmit} className="h-9 px-4 text-[12.5px]">
        <Gift className="w-3.5 h-3.5" strokeWidth={2.25} /> Give access
      </Btn>

      {result && (
        <div className="border border-gray-100 rounded-xl p-3 text-[12px]">
          <div className="font-extrabold mb-1">Granted {result.granted} · skipped {result.skipped}</div>
          {result.results.filter((r) => !r.ok).slice(0, 50).map((r) => (
            <div key={r.userId} className="text-gray-500">
              {names[r.userId] || r.userId.slice(0, 8)} — {r.message || r.code}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function UserPicker({ targets, setTargets }) {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState([])
  const timer = useRef(null)

  useEffect(() => {
    clearTimeout(timer.current)
    if (q.trim().length < 2) { setHits([]); return }
    timer.current = setTimeout(() => {
      adminApi.users({ q: q.trim(), limit: 8 }).then((r) => setHits(r.items ?? [])).catch(() => setHits([]))
    }, 250)
    return () => clearTimeout(timer.current)
  }, [q])

  const add = (u) => {
    if (!targets.some((t) => t.id === u.id)) {
      setTargets([...targets, { id: u.id, displayName: u.profile?.displayName, handle: u.profile?.handle, avatarUrl: u.profile?.avatarUrl }])
    }
    setQ('')
    setHits([])
  }

  return (
    <div>
      {targets.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {targets.map((t) => (
            <span key={t.id} className="inline-flex items-center gap-1.5 bg-gray-100 rounded-full pl-1 pr-2 py-0.5 text-[11.5px] font-bold">
              <Avatar profile={t} size={18} />
              {t.displayName || t.handle}
              <button type="button" onClick={() => setTargets(targets.filter((x) => x.id !== t.id))} aria-label="Remove" className="text-gray-400 hover:text-gray-700">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add a user or brand — name, @handle, email…" className={`${inputCls} pl-8`} />
        {hits.length > 0 && (
          <div className="absolute left-0 right-0 top-10 z-10 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
            {hits.map((u) => (
              <button key={u.id} type="button" onClick={() => add(u)} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-50 text-left">
                <Avatar profile={u.profile} size={24} />
                <div className="min-w-0">
                  <div className="text-[12.5px] font-extrabold truncate">{u.profile?.displayName || u.email}</div>
                  <div className="text-[10.5px] text-gray-400 truncate">@{u.profile?.handle} · {u.email} · {u.role}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
