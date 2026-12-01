'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BadgeCheck, Ban, Building2, Eye, Gift, KeyRound, Loader2, MapPin, PauseCircle, PlayCircle, Trash2, X } from 'lucide-react'
import { adminApi } from '@/lib/api-client'
import GrantForm from './GrantForm'
import { grantLabel, grantState, revokeGrantFlow } from './GrantsPanel'
import { Avatar, Btn, DaysPicker, Modal, Pill, STAFF_ROLE_LABEL, StatusPills, ago, fmtDate, fmtDateTime, inputCls } from './ui'

const SEVERITY = { csam_suspect: ['red', 'Child safety'], explicit: ['red', 'Explicit'], borderline: ['amber', 'Borderline'], report: ['gray', 'Report'] }

/** Right-side support view of one user: profile, plan, grants, network, posts, reports, notes, history + actions. */
export default function UserDrawer({ userId, me, showToast, onClose, onChanged }) {
  const [d, setD] = useState(null)
  const [busy, setBusy] = useState('')
  const [grantKind, setGrantKind] = useState(null)
  const can = (p) => me?.permissions?.includes(p)

  const load = () => adminApi.user(userId).then(setD).catch((e) => { showToast(e.message || 'Failed to load user', 'error'); onClose() })
  useEffect(() => { setD(null); load() }, [userId])

  const run = async (key, fn, okMsg) => {
    setBusy(key)
    try {
      await fn()
      if (okMsg) showToast(okMsg)
      await load()
      onChanged?.()
    } catch (e) {
      showToast(e.message || 'Action failed', 'error')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="fixed inset-0 z-[70]" onMouseDown={onClose}>
      <div className="absolute inset-0 bg-black/30" />
      <aside className="absolute right-0 top-0 bottom-0 w-full max-w-[600px] bg-white shadow-2xl flex flex-col" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
          <div className="text-[13px] font-extrabold text-gray-500 uppercase tracking-wider">User</div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-700"><X className="w-5 h-5" /></button>
        </div>
        {!d ? (
          <div className="flex-1 flex items-center justify-center"><Loader2 className="w-6 h-6 text-accent animate-spin" /></div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <Header d={d} />
            <Actions d={d} can={can} busy={busy} run={run} showToast={showToast} onGrant={setGrantKind} onDeleted={() => { onChanged?.(); onClose() }} />
            <ProfileSection p={d.profile} companies={d.companies} />
            <SubscriptionSection subs={d.subscriptions} />
            <GrantsSection grants={d.grants} canRevoke={can('grants')} showToast={showToast} onChanged={load} />
            <ConnectionsSection c={d.connections} />
            <PostsSection posts={d.posts} />
            <ReportsSection r={d.reports} />
            {can('users.notes') && <NotesSection userId={userId} notes={d.notes} showToast={showToast} onAdded={load} />}
            <HistorySection items={d.history} />
          </div>
        )}
      </aside>

      {grantKind && d && (
        <div onMouseDown={(e) => e.stopPropagation()}>
          <Modal title={grantKind === 'plan' ? 'Give a plan' : 'Give profile-viewer access'} onClose={() => setGrantKind(null)}>
            <GrantForm
              showToast={showToast}
              presetKind={grantKind}
              presetUsers={[{ id: d.account.id, displayName: d.profile?.displayName, handle: d.profile?.handle, avatarUrl: d.profile?.avatarUrl }]}
              onDone={() => { setGrantKind(null); load(); onChanged?.() }}
            />
          </Modal>
        </div>
      )}
    </div>
  )
}

function Section({ title, right, children }) {
  return (
    <section className="px-5 py-4 border-b border-gray-100">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-[11px] font-extrabold text-gray-400 uppercase tracking-wider">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  )
}

function Header({ d }) {
  const { account: a, profile: p } = d
  return (
    <div className="px-5 py-4 border-b border-gray-100 flex gap-3">
      <Avatar profile={p} size={56} />
      <div className="min-w-0 flex-1">
        <div className="text-[17px] font-extrabold truncate">{p?.displayName || a.email}</div>
        <div className="text-[12px] text-gray-400 truncate">
          {p?.handle ? <Link href={`/profile/${a.id}`} target="_blank" className="hover:underline">@{p.handle}</Link> : '—'} · {a.email}
          {a.emailVerified ? '' : ' (unverified email)'}
        </div>
        <div className="text-[11.5px] text-gray-500 mt-0.5">
          {a.role}{a.agencyType ? ` · ${a.agencyType}` : ''} · joined {fmtDate(a.createdAt)}{a.isBot ? ' · seeded bot' : ''}
        </div>
        <div className="mt-1.5"><StatusPills u={a} isVerified={p?.isVerified} /></div>
      </div>
    </div>
  )
}

function Actions({ d, can, busy, run, showToast, onGrant, onDeleted }) {
  const a = d.account
  const p = d.profile
  const [suspendDays, setSuspendDays] = useState(7)
  const [suspendReason, setSuspendReason] = useState('')
  const suspended = a.suspendedAt && (!a.suspendedUntil || new Date(a.suspendedUntil).getTime() > Date.now())

  const ban = () => {
    const reason = window.prompt(a.bannedAt ? 'Lift the ban? Reason (logged):' : 'Ban this account permanently? They are signed out everywhere.\nReason (logged):')
    if (reason === null) return
    if (reason.trim().length < 3) return showToast('Give a reason (min 3 characters)', 'error')
    run('ban', () => adminApi.ban(a.id, !a.bannedAt, reason.trim()), a.bannedAt ? 'Ban lifted' : 'Account banned')
  }
  const reset = () => {
    if (!window.confirm('Reset access? This signs the user out on every device and emails them a password-reset link.')) return
    const reason = window.prompt('Reason (optional, logged):') ?? ''
    run('reset', () => adminApi.resetAccess(a.id, reason.trim()), 'Signed out everywhere · reset email sent')
  }
  const del = async () => {
    if (!window.confirm(`Delete ${a.email} and all their data? This cannot be undone.`)) return
    try {
      await adminApi.deleteUser(a.id)
      showToast('User deleted')
      onDeleted()
    } catch (e) { showToast(e.message || 'Failed', 'error') }
  }

  const any = ['users.suspend', 'users.ban', 'users.verify', 'users.reset', 'users.roles', 'users.delete', 'grants'].some(can)
  if (!any) return null

  return (
    <Section title="Actions">
      <div className="flex flex-wrap gap-1.5">
        {can('users.verify') && (
          <Btn tone="blue" loading={busy === 'verify'} onClick={() => run('verify', () => adminApi.verify(a.id, !p?.isVerified), p?.isVerified ? 'Verified badge removed' : 'Verified badge given')}>
            <BadgeCheck className="w-3.5 h-3.5" /> {p?.isVerified ? 'Remove verified badge' : 'Verify'}
          </Btn>
        )}
        {can('users.reset') && <Btn loading={busy === 'reset'} onClick={reset}><KeyRound className="w-3.5 h-3.5" /> Reset access</Btn>}
        {can('grants') && <Btn tone="good" onClick={() => onGrant('plan')}><Gift className="w-3.5 h-3.5" /> Give plan</Btn>}
        {can('grants') && <Btn tone="good" onClick={() => onGrant('profile_views')}><Eye className="w-3.5 h-3.5" /> Give profile-viewer access</Btn>}
        {can('users.ban') && (
          <Btn tone="danger" loading={busy === 'ban'} onClick={ban}><Ban className="w-3.5 h-3.5" /> {a.bannedAt ? 'Lift ban' : 'Ban'}</Btn>
        )}
        {can('users.delete') && <Btn tone="danger" onClick={del}><Trash2 className="w-3.5 h-3.5" /> Delete</Btn>}
      </div>

      {can('users.suspend') && (
        <div className="mt-3 border border-gray-100 rounded-xl p-3">
          {suspended ? (
            <div className="flex items-center justify-between gap-2">
              <div className="text-[12px] text-gray-600">
                Suspended {ago(a.suspendedAt)}{a.suspendedUntil ? ` · until ${fmtDateTime(a.suspendedUntil)}` : ' · no end date'}
              </div>
              <Btn tone="good" loading={busy === 'suspend'} onClick={() => run('suspend', () => adminApi.suspend(a.id, false), 'Suspension lifted')}>
                <PlayCircle className="w-3.5 h-3.5" /> Lift suspension
              </Btn>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-[11px] font-extrabold text-gray-400 uppercase tracking-wider">Suspend</div>
              <DaysPicker value={suspendDays} onChange={setSuspendDays} presets={[1, 7, 30]} allowIndefinite />
              <div className="flex gap-2">
                <input value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} maxLength={500} placeholder="Reason (logged)" className={inputCls} />
                <Btn tone="warn" className="h-9 flex-shrink-0" loading={busy === 'suspend'}
                  onClick={() => run('suspend', () => adminApi.suspend(a.id, true, { days: suspendDays || null, reason: suspendReason.trim() }), 'Suspended · signed out everywhere').then(() => setSuspendReason(''))}>
                  <PauseCircle className="w-3.5 h-3.5" /> Suspend
                </Btn>
              </div>
            </div>
          )}
        </div>
      )}

      {can('users.roles') && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="text-[11px] font-extrabold text-gray-400 uppercase tracking-wider">
            Account role
            <select value={a.role} disabled={busy === 'role'}
              onChange={(e) => run('role', () => adminApi.setRole(a.id, e.target.value), 'Role updated')}
              className={`${inputCls} mt-1 normal-case tracking-normal font-bold`}>
              <option value="streamer">Streamer</option>
              <option value="company">Company</option>
              <option value="admin">Admin (full access)</option>
              {!['streamer', 'company', 'admin'].includes(a.role) && <option value={a.role}>{a.role}</option>}
            </select>
          </label>
          <label className="text-[11px] font-extrabold text-gray-400 uppercase tracking-wider">
            Staff role
            <select value={a.staffRole ?? ''} disabled={busy === 'staff' || a.role === 'admin'}
              onChange={(e) => run('staff', () => adminApi.setStaffRole(a.id, e.target.value || null), 'Staff role updated')}
              className={`${inputCls} mt-1 normal-case tracking-normal font-bold`}>
              <option value="">None</option>
              <option value="community_manager">{STAFF_ROLE_LABEL.community_manager}</option>
              <option value="support">{STAFF_ROLE_LABEL.support}</option>
            </select>
          </label>
        </div>
      )}
    </Section>
  )
}

function ProfileSection({ p, companies }) {
  if (!p) return <Section title="Profile"><div className="text-[12px] text-gray-400">No profile.</div></Section>
  return (
    <Section title="Profile">
      <div className="space-y-1 text-[12.5px] text-gray-700">
        {p.headline && <div className="font-bold">{p.headline}</div>}
        {(p.location || p.affiliation) && (
          <div className="flex flex-wrap gap-3 text-gray-500">
            {p.location && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{p.location}</span>}
            {p.affiliation && <span className="inline-flex items-center gap-1"><Building2 className="w-3 h-3" />{p.affiliation}</span>}
          </div>
        )}
        {p.category && <div className="text-gray-500">Category: {p.category}</div>}
        {p.bio && <p className="whitespace-pre-wrap text-gray-600">{p.bio}</p>}
        {p.platforms?.length > 0 && <div className="flex flex-wrap gap-1 pt-1">{p.platforms.map((x) => <Pill key={x}>{x}</Pill>)}</div>}
        <div className="text-gray-400 text-[11.5px]">{p.followersCount ?? 0} followers · {p.connectionsCount ?? 0} connections{p.isLive ? ' · live now' : ''}</div>
        {companies?.length > 0 && (
          <div className="pt-1 text-[12px]">
            Brand pages:{' '}
            {companies.map((c, i) => (
              <span key={c.id}>{i ? ', ' : ''}<span className="font-bold">{c.name}</span>{c.isVerified ? ' ✓' : ''}</span>
            ))}
          </div>
        )}
      </div>
    </Section>
  )
}

function SubscriptionSection({ subs }) {
  const live = subs.find((s) => ['active', 'past_due', 'trialing'].includes(s.status) && (s.provider !== 'grant' || new Date(s.currentPeriodEnd).getTime() > Date.now()))
  const provider = (s) => ({ stripe: 'Stripe (web)', apple: 'App Store', google: 'Google Play', grant: 'Given by staff' }[s.provider] || s.provider)
  return (
    <Section title="Subscription">
      <div className="text-[13px] font-extrabold mb-1">
        {live ? <>{live.plan} <span className="font-normal text-gray-500">· {provider(live)} · {live.status}{live.currentPeriodEnd ? ` · ${live.cancelAtPeriodEnd ? 'ends' : 'renews'} ${fmtDate(live.currentPeriodEnd)}` : ''}</span></> : 'Free'}
      </div>
      {subs.length > 0 && (
        <div className="space-y-0.5">
          {subs.map((s) => (
            <div key={s.id} className="text-[11.5px] text-gray-500">
              {fmtDate(s.createdAt)} · <span className="font-bold text-gray-600">{s.plan}</span> · {provider(s)} · {s.status}
              {s.currentPeriodEnd ? ` · period end ${fmtDate(s.currentPeriodEnd)}` : ''}
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}

function GrantsSection({ grants, canRevoke, showToast, onChanged }) {
  if (!grants.length) return null
  return (
    <Section title="Grants">
      <div className="space-y-2">
        {grants.map((g) => {
          const st = grantState(g)
          return (
            <div key={g.id} className="flex items-start justify-between gap-2 text-[12px]">
              <div className="min-w-0">
                <div className="font-bold capitalize">{grantLabel(g)} <Pill tone={st.tone}>{st.label}</Pill></div>
                <div className="text-gray-500">{fmtDate(g.startsAt)} → {fmtDate(g.endsAt)} · {g.reason}</div>
              </div>
              {canRevoke && !g.endedAt && <Btn tone="danger" onClick={async () => { if (await revokeGrantFlow(g, showToast)) onChanged() }}>Revoke</Btn>}
            </div>
          )
        })}
      </div>
    </Section>
  )
}

function ConnectionsSection({ c }) {
  return (
    <Section title={`Connections · ${c.total}`}>
      {c.recent.length === 0 ? <div className="text-[12px] text-gray-400">No connections yet.</div> : (
        <div className="flex flex-wrap gap-2">
          {c.recent.map((x) => (
            <Link key={x.id} href={`/profile/${x.peer.id}`} target="_blank" className="inline-flex items-center gap-1.5 bg-gray-50 rounded-full pl-1 pr-2.5 py-0.5 text-[11.5px] font-bold hover:bg-gray-100">
              <Avatar profile={x.peer} size={20} /> {x.peer.displayName}
            </Link>
          ))}
        </div>
      )}
    </Section>
  )
}

function PostsSection({ posts }) {
  return (
    <Section title={`Posts · ${posts.total}`}>
      {posts.recent.length === 0 ? <div className="text-[12px] text-gray-400">No posts.</div> : (
        <div className="space-y-2">
          {posts.recent.map((p) => (
            <div key={p.id} className="flex gap-2 text-[12px]">
              {p.mediaUrl
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={p.mediaUrl} alt="" className="w-12 h-12 rounded-lg object-cover flex-shrink-0 bg-gray-100" />
                : null}
              <div className="min-w-0">
                <div className="text-gray-700 line-clamp-2">{p.repostOfId ? '↻ Repost · ' : ''}{p.content}</div>
                <div className="text-[11px] text-gray-400">{ago(p.createdAt)} · {p.likesCount} likes · {p.commentsCount} comments</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}

function ReportsSection({ r }) {
  return (
    <Section title={`Reports & flags · ${r.against.length}`} right={<span className="text-[11px] text-gray-400">filed by them: {r.filedCount}</span>}>
      {r.against.length === 0 ? <div className="text-[12px] text-gray-400">Nothing reported or flagged.</div> : (
        <div className="space-y-1.5">
          {r.against.map((m) => {
            const [tone, label] = SEVERITY[m.severity] || ['gray', m.severity]
            return (
              <div key={m.id} className="text-[12px] text-gray-600">
                <Pill tone={tone}>{label}</Pill> {m.targetType}{m.reason ? ` · ${m.reason}` : ''} · <span className="font-bold">{m.status}</span> · {ago(m.createdAt)}
                {m.resolutionNote ? <span className="text-gray-400"> · “{m.resolutionNote}”</span> : null}
              </div>
            )
          })}
        </div>
      )}
    </Section>
  )
}

function NotesSection({ userId, notes, showToast, onAdded }) {
  const [body, setBody] = useState('')
  const [saving, setSaving] = useState(false)
  const add = async () => {
    if (!body.trim()) return
    setSaving(true)
    try {
      await adminApi.addNote(userId, body.trim())
      setBody('')
      await onAdded()
    } catch (e) { showToast(e.message || 'Could not save note', 'error') } finally { setSaving(false) }
  }
  return (
    <Section title="Internal notes">
      <div className="flex gap-2 mb-2">
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={2} maxLength={2000} placeholder="Only staff can see notes"
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-[12.5px] outline-none focus:border-accent resize-y" />
        <Btn tone="dark" className="self-end h-9" loading={saving} disabled={!body.trim()} onClick={add}>Add</Btn>
      </div>
      {notes.length === 0 ? <div className="text-[12px] text-gray-400">No notes yet.</div> : (
        <div className="space-y-2">
          {notes.map((n) => (
            <div key={n.id} className="bg-amber-50/60 border border-amber-100 rounded-lg px-3 py-2">
              <div className="text-[12.5px] text-gray-700 whitespace-pre-wrap">{n.body}</div>
              <div className="text-[10.5px] text-gray-400 mt-0.5">{n.author?.displayName || 'Staff'} · {fmtDateTime(n.createdAt)}</div>
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}

export function actionLabel(action) {
  return action.replace(/[._]/g, ' ')
}

function HistorySection({ items }) {
  return (
    <Section title="Account history">
      {items.length === 0 ? <div className="text-[12px] text-gray-400">No staff actions yet.</div> : (
        <div className="space-y-1.5">
          {items.map((h) => (
            <div key={h.id} className="text-[12px]">
              <span className="text-gray-400">{fmtDateTime(h.createdAt)}</span>{' · '}
              <span className="font-bold">{h.actor?.id ? (h.actor.displayName || h.actor.email) : 'System'}</span>{' · '}
              <span className="capitalize">{actionLabel(h.action)}</span>
              {h.reason ? <span className="text-gray-500"> — {h.reason}</span> : null}
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}
