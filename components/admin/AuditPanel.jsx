'use client'
import { useEffect, useState } from 'react'
import { adminApi } from '@/lib/api-client'
import { actionLabel } from './UserDrawer'
import { Empty, SectionCard, Spinner, fmtDateTime } from './ui'

const ACTIONS = [
  'user.suspend', 'user.unsuspend', 'user.ban', 'user.unban', 'user.verify', 'user.unverify', 'user.reset_access',
  'user.role', 'user.staff_role', 'user.note', 'user.delete',
  'grant.create', 'grant.revoke', 'grant.expire',
  'moderation.approve', 'moderation.dismiss_report', 'moderation.remove', 'post.delete',
  'top.pin', 'top.exclude', 'top.feature', 'top.update', 'top.remove_override', 'top.rules',
  'plan.update', 'setting.update', 'billing.refund',
]

/** Who did what, when and why — every staff action and system expiry. */
export default function AuditPanel({ showToast, openUser }) {
  const [action, setAction] = useState('')
  const [data, setData] = useState(null)
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    setData(null)
    adminApi.audit({ action: action || undefined })
      .then(setData)
      .catch((e) => { showToast(e.message || 'Failed', 'error'); setData({ items: [], nextCursor: null }) })
  }, [action])

  const more = () => {
    setLoadingMore(true)
    adminApi.audit({ action: action || undefined, cursor: data.nextCursor })
      .then((r) => setData((cur) => ({ items: [...cur.items, ...(r.items ?? [])], nextCursor: r.nextCursor })))
      .catch((e) => showToast(e.message || 'Failed', 'error'))
      .finally(() => setLoadingMore(false))
  }

  return (
    <SectionCard
      title="Audit log"
      hint="Every staff action, plus automatic ones (grant expiry, child-safety suspensions) by System."
      right={
        <select value={action} onChange={(e) => setAction(e.target.value)} className="h-8 px-3 bg-white border border-gray-200 rounded-full text-[12px] outline-none focus:border-accent">
          <option value="">All actions</option>
          {ACTIONS.map((a) => <option key={a} value={a}>{actionLabel(a)}</option>)}
        </select>
      }>
      {!data ? <Spinner /> : data.items.length === 0 ? <Empty>No entries.</Empty> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[12.5px]">
            <thead>
              <tr className="text-[10.5px] font-extrabold text-gray-400 uppercase tracking-wider border-b border-gray-100">
                <th className="text-left px-5 py-2.5">When</th>
                <th className="text-left px-3 py-2.5">Who</th>
                <th className="text-left px-3 py-2.5">Action</th>
                <th className="text-left px-3 py-2.5">Target</th>
                <th className="text-left px-3 py-2.5">Why</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((h) => (
                <tr key={h.id} className="border-b border-gray-50 align-top">
                  <td className="px-5 py-2.5 text-gray-500 whitespace-nowrap">{fmtDateTime(h.createdAt)}</td>
                  <td className="px-3 py-2.5 font-bold">{h.actor?.id ? (h.actor.displayName || h.actor.email) : 'System'}</td>
                  <td className="px-3 py-2.5 capitalize">{actionLabel(h.action)}</td>
                  <td className="px-3 py-2.5">
                    {h.targetUserId
                      ? <button type="button" onClick={() => openUser(h.targetUserId)} className="font-bold text-accent hover:underline">Open user</button>
                      : <span className="text-gray-400">{h.targetType ? `${h.targetType}${h.targetId ? ` ${String(h.targetId).slice(0, 8)}` : ''}` : '—'}</span>}
                  </td>
                  <td className="px-3 py-2.5 text-gray-600 max-w-[280px]">{h.reason || <span className="text-gray-300">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data?.nextCursor && (
        <div className="p-3 text-center border-t border-gray-100">
          <button type="button" onClick={more} disabled={loadingMore} className="text-[12px] font-bold text-accent disabled:opacity-50">{loadingMore ? 'Loading…' : 'Load more'}</button>
        </div>
      )}
    </SectionCard>
  )
}
