'use client'
import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { adminApi } from '@/lib/api-client'
import { Empty, Spinner, StatusPills, Who, ago } from './ui'

/** Support look-up: search anyone by name, @handle, email or brand; click a row for the full user view. */
export default function UsersPanel({ showToast, openUser, refreshKey }) {
  const [data, setData] = useState({ items: [], nextCursor: null })
  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)

  const load = () => {
    setLoading(true)
    adminApi.users({ q: q.trim() || undefined, role: roleFilter || undefined, limit: 50 })
      .then(setData)
      .catch((e) => showToast(e.message || 'Failed', 'error'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [roleFilter, refreshKey])

  const more = () => {
    setLoadingMore(true)
    adminApi.users({ q: q.trim() || undefined, role: roleFilter || undefined, limit: 50, cursor: data.nextCursor })
      .then((r) => setData((cur) => ({ items: [...cur.items, ...(r.items ?? [])], nextCursor: r.nextCursor })))
      .catch((e) => showToast(e.message || 'Failed', 'error'))
      .finally(() => setLoadingMore(false))
  }

  return (
    <div>
      <form className="flex items-center gap-2 mb-3 flex-wrap" onSubmit={(e) => { e.preventDefault(); load() }}>
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, @handle, email or brand…"
            className="w-full h-9 pl-8 pr-3 bg-white border border-gray-200 rounded-full text-[13px] outline-none focus:border-accent" />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
          className="h-9 px-3 bg-white border border-gray-200 rounded-full text-[12.5px] outline-none focus:border-accent">
          <option value="">All roles</option>
          <option value="streamer">Streamer</option>
          <option value="company">Company</option>
          <option value="admin">Admin</option>
        </select>
        <button type="submit" className="h-9 px-4 bg-gray-900 text-white font-bold text-[12px] rounded-full">Search</button>
      </form>

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? <Spinner /> : data.items.length === 0 ? <Empty>No users match.</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-[12.5px]">
              <thead>
                <tr className="text-[10.5px] font-extrabold text-gray-400 uppercase tracking-wider border-b border-gray-100">
                  <th className="text-left px-4 py-2.5">User</th>
                  <th className="text-left px-4 py-2.5">Email</th>
                  <th className="text-left px-4 py-2.5">Role</th>
                  <th className="text-left px-4 py-2.5">Status</th>
                  <th className="text-left px-4 py-2.5">Joined</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id} onClick={() => openUser(u.id)} className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer">
                    <td className="px-4 py-2.5"><Who profile={u.profile} /></td>
                    <td className="px-4 py-2.5 text-gray-600 truncate max-w-[220px]">{u.email}</td>
                    <td className="px-4 py-2.5 text-gray-600 capitalize">{u.role}</td>
                    <td className="px-4 py-2.5"><StatusPills u={u} isVerified={u.profile?.isVerified} /></td>
                    <td className="px-4 py-2.5 text-gray-400">{ago(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && data.nextCursor && (
          <div className="p-3 text-center border-t border-gray-100">
            <button type="button" onClick={more} disabled={loadingMore} className="text-[12px] font-bold text-accent disabled:opacity-50">
              {loadingMore ? 'Loading…' : 'Load more'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
