'use client'
import { useEffect, useState } from 'react'
import { BarChart3, CreditCard, Gift, Loader2, ScrollText, ShieldCheck, Trophy, Users as UsersIcon } from 'lucide-react'
import { adminApi } from '@/lib/api-client'
import { useAppStore, useAuthStore } from '@/lib/store'
import { formatDistanceToNow } from 'date-fns'
import AuditPanel from './AuditPanel'
import GrantsPanel from './GrantsPanel'
import ModerationPanel from './ModerationPanel'
import TopPanel from './TopPanel'
import UserDrawer from './UserDrawer'
import UsersPanel from './UsersPanel'
import { STAFF_ROLE_LABEL, SectionCard } from './ui'

// Tabs and the permission each needs (see streamia_api src/middleware/staff.ts).
const TABS = [
  { id: 'overview',   label: 'Overview',   Icon: BarChart3,   perm: 'users.read' },
  { id: 'users',      label: 'Users',      Icon: UsersIcon,   perm: 'users.read' },
  { id: 'moderation', label: 'Moderation', Icon: ShieldCheck, perm: 'moderation' },
  { id: 'grants',     label: 'Grants',     Icon: Gift,        perm: 'grants' },
  { id: 'top',        label: 'Top',        Icon: Trophy,      perm: 'top' },
  { id: 'billing',    label: 'Billing',    Icon: CreditCard,  perm: 'billing' },
  { id: 'audit',      label: 'Audit log',  Icon: ScrollText,  perm: 'audit' },
]

export default function AdminPage() {
  const { user } = useAuthStore()
  const { showToast } = useAppStore()
  const [me, setMe] = useState(undefined) // undefined = loading, null = not staff
  const [tab, setTab] = useState('overview')
  const [openUserId, setOpenUserId] = useState(null)
  const [pending, setPending] = useState(0)
  const [usersRefresh, setUsersRefresh] = useState(0)

  const isStaff = user?.role === 'admin' || Boolean(user?.staffRole)
  useEffect(() => {
    if (!user) return
    if (!isStaff) { setMe(null); return }
    adminApi.me().then(setMe).catch(() => setMe(null))
  }, [user?.id, isStaff])

  const tabs = me ? TABS.filter((t) => me.permissions.includes(t.perm)) : []
  useEffect(() => {
    if (tabs.length && !tabs.some((t) => t.id === tab)) setTab(tabs[0].id)
  }, [me])

  // Pending count for the Moderation tab badge.
  const setCounts = (counts) => setPending(Object.values(counts || {}).reduce((a, b) => a + b, 0))
  useEffect(() => {
    if (me?.permissions.includes('moderation')) adminApi.moderation({ status: 'pending' }).then((r) => setCounts(r.counts)).catch(() => {})
  }, [me])

  if (me === undefined) return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 text-accent animate-spin" /></div>

  if (!me) {
    return (
      <div className="max-w-[800px] mx-auto px-4 py-16 text-center">
        <ShieldCheck className="w-10 h-10 text-gray-300 mx-auto mb-3" strokeWidth={1.5} />
        <div className="text-[16px] font-extrabold">Admins only</div>
        <div className="text-sm text-gray-400 mt-1">You do not have permission to view this page.</div>
      </div>
    )
  }

  const openUser = (id) => setOpenUserId(id)

  return (
    <div className="max-w-[1100px] mx-auto px-4 py-5">
      <div className="flex items-center gap-2 mb-4">
        <ShieldCheck className="w-5 h-5 text-accent" strokeWidth={2.5} />
        <h1 className="text-[22px] font-extrabold tracking-tight">Admin</h1>
        <span className="text-[11px] font-extrabold bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{STAFF_ROLE_LABEL[me.role]}</span>
      </div>

      <div className="flex items-center gap-px border-b border-gray-200 mb-4 overflow-x-auto">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`relative inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-bold transition whitespace-nowrap
              ${tab === id ? 'text-gray-900' : 'text-gray-400 hover:text-gray-700'}`}>
            <Icon className="w-4 h-4" strokeWidth={2.25} />
            {label}
            {id === 'moderation' && pending > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center">{pending > 99 ? '99+' : pending}</span>
            )}
            {tab === id && <span className="absolute left-0 right-0 bottom-[-1px] h-[2px] bg-gray-900 rounded" />}
          </button>
        ))}
      </div>

      {tab === 'overview'   && <OverviewTab showToast={showToast} />}
      {tab === 'users'      && <UsersPanel showToast={showToast} openUser={openUser} refreshKey={usersRefresh} />}
      {tab === 'moderation' && <ModerationPanel showToast={showToast} openUser={openUser} onCounts={setCounts} />}
      {tab === 'grants'     && <GrantsPanel showToast={showToast} openUser={openUser} />}
      {tab === 'top'        && <TopPanel showToast={showToast} openUser={openUser} />}
      {tab === 'billing'    && <BillingTab showToast={showToast} />}
      {tab === 'audit'      && <AuditPanel showToast={showToast} openUser={openUser} />}

      {openUserId && (
        <UserDrawer
          userId={openUserId}
          me={me}
          showToast={showToast}
          onClose={() => setOpenUserId(null)}
          onChanged={() => setUsersRefresh((n) => n + 1)}
        />
      )}
    </div>
  )
}

function OverviewTab({ showToast }) {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    adminApi.stats()
      .then(setStats)
      .catch((e) => showToast(e.message || 'Failed to load stats', 'error'))
  }, [])
  if (!stats) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 text-accent animate-spin" /></div>

  const cards = [
    { label: 'Total users',      value: stats.users.total,            sub: `+${stats.users.newLast7d} this week` },
    { label: 'Active users',     value: stats.users.active,           sub: 'not suspended' },
    { label: 'Posts',            value: stats.posts.total,            sub: `+${stats.posts.newLast7d} this week` },
    { label: 'Messages',         value: stats.messages.total,         sub: 'total sent' },
    { label: 'Companies',        value: stats.companies.total,        sub: 'brand pages' },
    { label: 'Active subs',      value: stats.subscriptions.active,   sub: 'paid or granted plan' },
  ]
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {cards.map((c) => (
        <div key={c.label} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <div className="text-[11px] font-extrabold text-gray-400 uppercase tracking-wider">{c.label}</div>
          <div className="text-[26px] font-extrabold tracking-tight mt-1">{Number(c.value).toLocaleString()}</div>
          <div className="text-[11.5px] text-gray-400 mt-1">{c.sub}</div>
        </div>
      ))}
    </div>
  )
}

// ── Billing ──
function BillingTab({ showToast }) {
  return (
    <div className="space-y-6">
      <MobilePurchasePanel showToast={showToast} />
      <PlansEditor showToast={showToast} />
      <PaymentsPanel showToast={showToast} />
      <DisputesPanel showToast={showToast} />
    </div>
  )
}

// Which purchase path the mobile app offers. 'web' = plans are bought here on
// the site and the app only shows/manages them; 'iap' = App Store / Google Play
// via RevenueCat. Flippable without a deploy (App Review can require it).
function MobilePurchasePanel({ showToast }) {
  const [mode, setMode] = useState(null)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    adminApi.settings()
      .then((r) => setMode(r?.settings?.['billing.purchaseMode'] ?? 'web'))
      .catch((e) => showToast(e.message || 'Failed to load settings', 'error'))
  }, [])
  const save = async (next) => {
    setSaving(true)
    try {
      await adminApi.updateSetting('billing.purchaseMode', next)
      setMode(next)
      showToast(`Mobile purchases: ${next === 'iap' ? 'App Store / Google Play' : 'web only'}`)
    } catch (e) {
      showToast(e.message || 'Could not save', 'error')
    } finally {
      setSaving(false)
    }
  }
  return (
    <SectionCard title="Mobile purchases" hint="How the iOS / Android app sells plans. 'Web only' shows plan status in the app and sends people here to buy; 'In-app (IAP)' uses Apple / Google billing through RevenueCat.">
      <div className="px-5 py-4 flex flex-wrap gap-2">
        {[
          { value: 'web', label: 'Web only' },
          { value: 'iap', label: 'In-app (IAP)' },
        ].map((opt) => (
          <button key={opt.value} onClick={() => save(opt.value)} disabled={saving || mode === null}
            className={`px-4 h-9 rounded-full text-[12.5px] font-bold border transition disabled:opacity-60
              ${mode === opt.value ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600 hover:border-gray-400'}`}>
            {opt.label}
          </button>
        ))}
      </div>
    </SectionCard>
  )
}

function money(cents, currency) {
  return `${(Number(cents || 0) / 100).toFixed(2)} ${(currency || 'usd').toUpperCase()}`
}

function StatusBadge({ status }) {
  const map = {
    paid: 'bg-emerald-50 text-emerald-700',
    failed: 'bg-red-50 text-red-700',
    refunded: 'bg-gray-100 text-gray-600',
    partially_refunded: 'bg-amber-50 text-amber-700',
    disputed: 'bg-red-50 text-red-700',
  }
  return <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${map[status] || 'bg-gray-100 text-gray-600'}`}>{status}</span>
}

function PlansEditor({ showToast }) {
  const [plans, setPlans] = useState(null)
  const load = () =>
    adminApi.plans().then((r) => setPlans(r.items ?? [])).catch((e) => showToast(e.message || 'Failed to load plans', 'error'))
  useEffect(() => { load() }, [])
  return (
    <SectionCard title="Plans" hint="Enter the Stripe price IDs after creating the products in the Stripe Dashboard, and the App Store / Play product IDs (RevenueCat) for in-app purchases.">
      {!plans ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 text-accent animate-spin" /></div>
      ) : plans.length === 0 ? (
        <div className="px-5 py-6 text-center text-[12.5px] text-gray-400">No plans yet — run the DB migration.</div>
      ) : (
        <div className="divide-y divide-gray-50">
          {plans.map((p) => <PlanRow key={p.id} plan={p} showToast={showToast} onSaved={load} />)}
        </div>
      )}
    </SectionCard>
  )
}

function PlanRow({ plan, showToast, onSaved }) {
  const [monthly, setMonthly] = useState(plan.stripePriceIdMonthly ?? '')
  const [yearly, setYearly] = useState(plan.stripePriceIdYearly ?? '')
  const [iapMonthly, setIapMonthly] = useState(plan.rcProductIds?.monthly ?? '')
  const [iapYearly, setIapYearly] = useState(plan.rcProductIds?.yearly ?? '')
  const [active, setActive] = useState(!!plan.active)
  const [saving, setSaving] = useState(false)
  const save = async () => {
    setSaving(true)
    try {
      await adminApi.updatePlan(plan.id, {
        stripePriceIdMonthly: monthly.trim() || null,
        stripePriceIdYearly: yearly.trim() || null,
        rcProductIds: {
          ...(iapMonthly.trim() ? { monthly: iapMonthly.trim() } : {}),
          ...(iapYearly.trim() ? { yearly: iapYearly.trim() } : {}),
        },
        active,
      })
      showToast('Plan updated')
      onSaved()
    } catch (e) {
      showToast(e.message || 'Could not save', 'error')
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="px-5 py-4 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="text-[13px] font-extrabold capitalize">
          {plan.name}
          <span className="text-gray-400 font-normal">
            {' · '}{plan.key} · {plan.audience}
            {plan.amountMonthly != null ? ` · $${plan.amountMonthly / 100}/mo` : ''}
            {plan.trialDays ? ` · ${plan.trialDays}d trial` : ''}
          </span>
        </div>
        <label className="flex items-center gap-1.5 text-[11.5px] font-bold text-gray-600 flex-shrink-0">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active
        </label>
      </div>
      <div className="grid sm:grid-cols-2 gap-2">
        <input value={monthly} onChange={(e) => setMonthly(e.target.value)} placeholder="Monthly price ID (price_…)"
          className="h-9 border border-gray-200 rounded-lg px-3 text-[12.5px] outline-none focus:border-accent" />
        <input value={yearly} onChange={(e) => setYearly(e.target.value)} placeholder="Yearly price ID (optional)"
          className="h-9 border border-gray-200 rounded-lg px-3 text-[12.5px] outline-none focus:border-accent" />
        <input value={iapMonthly} onChange={(e) => setIapMonthly(e.target.value)} placeholder="App Store / Play monthly product ID"
          className="h-9 border border-gray-200 rounded-lg px-3 text-[12.5px] outline-none focus:border-accent" />
        <input value={iapYearly} onChange={(e) => setIapYearly(e.target.value)} placeholder="App Store / Play yearly product ID (optional)"
          className="h-9 border border-gray-200 rounded-lg px-3 text-[12.5px] outline-none focus:border-accent" />
      </div>
      <button onClick={save} disabled={saving}
        className="h-9 px-4 btn-gradient text-white rounded-lg text-[12.5px] font-bold disabled:opacity-60 inline-flex items-center gap-2">
        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null} Save
      </button>
    </div>
  )
}

function PaymentsPanel({ showToast }) {
  const [rows, setRows] = useState(null)
  const load = () =>
    adminApi.payments(100).then((r) => setRows(r.items ?? [])).catch((e) => showToast(e.message || 'Failed', 'error'))
  useEffect(() => { load() }, [])
  const refund = async (p) => {
    if (!p.stripePaymentIntentId && !p.stripeChargeId) return showToast('No payment intent / charge to refund', 'error')
    if (!window.confirm(`Refund ${money(p.amount, p.currency)}?`)) return
    try {
      await adminApi.createRefund(
        p.stripePaymentIntentId
          ? { paymentIntentId: p.stripePaymentIntentId, reason: 'requested_by_customer' }
          : { chargeId: p.stripeChargeId, reason: 'requested_by_customer' },
      )
      showToast('Refund issued')
      load()
    } catch (e) {
      showToast(e.message || 'Refund failed', 'error')
    }
  }
  return (
    <SectionCard title="Payments" hint="Every invoice / charge. Issue a refund from here.">
      {!rows ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 text-accent animate-spin" /></div>
      ) : rows.length === 0 ? (
        <div className="px-5 py-6 text-center text-[12.5px] text-gray-400">No payments yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[12.5px]">
            <thead>
              <tr className="text-left text-gray-400 border-b border-gray-100">
                <th className="px-5 py-2 font-bold">Date</th>
                <th className="px-3 py-2 font-bold">Amount</th>
                <th className="px-3 py-2 font-bold">Status</th>
                <th className="px-3 py-2 font-bold">Kind</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-b border-gray-50">
                  <td className="px-5 py-2.5 text-gray-500">{formatDistanceToNow(new Date(p.createdAt), { addSuffix: true })}</td>
                  <td className="px-3 py-2.5 font-bold">
                    {money(p.amount, p.currency)}
                    {p.amountRefunded > 0 ? <span className="text-gray-400 font-normal"> (−{money(p.amountRefunded, p.currency)})</span> : null}
                  </td>
                  <td className="px-3 py-2.5"><StatusBadge status={p.status} /></td>
                  <td className="px-3 py-2.5 text-gray-500">{p.kind}</td>
                  <td className="px-3 py-2.5 text-right">
                    {(p.status === 'paid' || p.status === 'partially_refunded') && (p.stripePaymentIntentId || p.stripeChargeId) ? (
                      <button onClick={() => refund(p)}
                        className="px-2.5 py-1 text-[11px] font-bold text-red-600 border border-red-200 rounded-full hover:border-red-400">
                        Refund
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  )
}

function DisputesPanel({ showToast }) {
  const [rows, setRows] = useState(null)
  useEffect(() => {
    adminApi.disputes(100).then((r) => setRows(r.items ?? [])).catch((e) => showToast(e.message || 'Failed', 'error'))
  }, [])
  return (
    <SectionCard title="Disputes" hint="Chargebacks — respond with evidence in the Stripe Dashboard before the due date.">
      {!rows ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 text-accent animate-spin" /></div>
      ) : rows.length === 0 ? (
        <div className="px-5 py-6 text-center text-[12.5px] text-gray-400">No disputes.</div>
      ) : (
        <div className="divide-y divide-gray-50">
          {rows.map((d) => (
            <div key={d.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-[12.5px] font-bold">
                  {money(d.amount, d.currency)} · <span className="text-gray-500 font-normal">{d.reason || 'unknown'}</span>
                </div>
                <div className="text-[11px] text-gray-400">
                  {d.status}
                  {d.evidenceDueBy ? ` · evidence due ${new Date(d.evidenceDueBy).toLocaleDateString()}` : ''}
                </div>
              </div>
              <StatusBadge status={d.status} />
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  )
}
