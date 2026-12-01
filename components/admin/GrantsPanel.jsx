'use client'
import { useEffect, useState } from 'react'
import { adminApi } from '@/lib/api-client'
import GrantForm from './GrantForm'
import { Btn, Empty, Pill, SectionCard, Spinner, Who, ago, fmtDate } from './ui'

export function grantLabel(g) {
  return g.kind === 'plan' ? `${g.plan} plan` : 'Profile-viewer access'
}

export function grantState(g) {
  if (g.revokedAt) return { tone: 'gray', label: 'Revoked' }
  if (g.endedAt) return { tone: 'gray', label: 'Ended' }
  if (new Date(g.startsAt).getTime() > Date.now()) return { tone: 'violet', label: 'Scheduled' }
  return { tone: 'green', label: `Ends ${ago(g.endsAt)}` }
}

export async function revokeGrantFlow(g, showToast) {
  const reason = window.prompt(`Revoke ${grantLabel(g)}? The user goes back to free now.\nReason (logged):`)
  if (reason === null) return false
  if (reason.trim().length < 3) { showToast('Give a reason (min 3 characters)', 'error'); return false }
  try {
    await adminApi.revokeGrant(g.id, reason.trim())
    showToast('Grant revoked')
    return true
  } catch (e) {
    showToast(e.message || 'Could not revoke', 'error')
    return false
  }
}

export default function GrantsPanel({ showToast, openUser }) {
  const [status, setStatus] = useState('open')
  const [rows, setRows] = useState(null)

  const load = () => {
    setRows(null)
    adminApi.grants({ status }).then((r) => setRows(r.items ?? [])).catch((e) => { showToast(e.message || 'Failed', 'error'); setRows([]) })
  }
  useEffect(() => { load() }, [status])

  return (
    <div className="space-y-6">
      <SectionCard title="Give access" hint="A plan or “who viewed my profile” for a number of days — to chosen users or every brand. Every grant is logged with who, when and why.">
        <div className="p-5"><GrantForm showToast={showToast} onDone={load} /></div>
      </SectionCard>

      <SectionCard
        title={status === 'open' ? 'Active grants' : 'Ended grants'}
        right={
          <div className="flex gap-1">
            {[['open', 'Active'], ['ended', 'Ended']].map(([v, l]) => (
              <button key={v} type="button" onClick={() => setStatus(v)}
                className={`h-7 px-3 rounded-full text-[11px] font-bold border ${status === v ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-500'}`}>{l}</button>
            ))}
          </div>
        }>
        {!rows ? <Spinner /> : rows.length === 0 ? <Empty>No {status === 'open' ? 'active' : 'ended'} grants.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-[12.5px]">
              <thead>
                <tr className="text-[10.5px] font-extrabold text-gray-400 uppercase tracking-wider border-b border-gray-100">
                  <th className="text-left px-5 py-2.5">User</th>
                  <th className="text-left px-3 py-2.5">What</th>
                  <th className="text-left px-3 py-2.5">Period</th>
                  <th className="text-left px-3 py-2.5">By · reason</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {rows.map((g) => {
                  const st = grantState(g)
                  return (
                    <tr key={g.id} className="border-b border-gray-50 align-top">
                      <td className="px-5 py-2.5"><Who profile={g.user} sub={g.user?.role} onClick={() => openUser(g.user.id)} /></td>
                      <td className="px-3 py-2.5">
                        <div className="font-bold capitalize">{grantLabel(g)}</div>
                        {g.batchId && <div className="text-[10.5px] text-gray-400">bulk</div>}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="text-gray-600">{fmtDate(g.startsAt)} → {fmtDate(g.endsAt)}</div>
                        <Pill tone={st.tone}>{st.label}</Pill>
                      </td>
                      <td className="px-3 py-2.5 max-w-[260px]">
                        <div className="text-gray-600 truncate">{g.grantedBy?.displayName || 'Staff'} · {ago(g.createdAt)}</div>
                        <div className="text-[11.5px] text-gray-400 truncate" title={g.reason}>{g.reason}</div>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {!g.endedAt && <Btn tone="danger" onClick={async () => { if (await revokeGrantFlow(g, showToast)) load() }}>Revoke</Btn>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  )
}
