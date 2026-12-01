'use client'
// Small building blocks shared by the admin control center panels.
import { format, formatDistanceToNow } from 'date-fns'
import { Loader2, X } from 'lucide-react'

export const ago = (d) => (d ? formatDistanceToNow(new Date(d), { addSuffix: true }) : '—')
export const fmtDate = (d) => (d ? format(new Date(d), 'd MMM yyyy') : '—')
export const fmtDateTime = (d) => (d ? format(new Date(d), 'd MMM yyyy, HH:mm') : '—')

export const STAFF_ROLE_LABEL = { admin: 'Admin', community_manager: 'Community manager', support: 'Support' }

export const inputCls = 'h-9 w-full border border-gray-200 rounded-lg px-3 text-[12.5px] outline-none focus:border-accent bg-white'
export const btnCls = 'inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-full text-[11.5px] font-bold border transition disabled:opacity-50'
export const btnTone = {
  neutral: 'border-gray-200 text-gray-700 hover:border-gray-400',
  dark: 'bg-gray-900 border-gray-900 text-white hover:bg-gray-800',
  danger: 'border-red-200 text-red-600 hover:bg-red-50',
  warn: 'border-amber-300 text-amber-700 hover:bg-amber-50',
  good: 'border-emerald-300 text-emerald-700 hover:bg-emerald-50',
  blue: 'border-sky-300 text-sky-700 hover:bg-sky-50',
}

export function Btn({ tone = 'neutral', className = '', loading, children, ...rest }) {
  return (
    <button type="button" className={`${btnCls} ${btnTone[tone]} ${className}`} disabled={loading || rest.disabled} {...rest}>
      {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
      {children}
    </button>
  )
}

export function Spinner({ className = 'py-8' }) {
  return <div className={`flex justify-center ${className}`}><Loader2 className="w-6 h-6 text-accent animate-spin" /></div>
}

export function Empty({ children }) {
  return <div className="text-center py-10 text-sm text-gray-400">{children}</div>
}

export function SectionCard({ title, hint, right, children }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="px-5 py-3.5 border-b border-gray-100 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[13.5px] font-extrabold">{title}</div>
          {hint && <div className="text-[11.5px] text-gray-400 mt-0.5">{hint}</div>}
        </div>
        {right}
      </div>
      {children}
    </div>
  )
}

const PILL = {
  gray: 'bg-gray-100 text-gray-600',
  green: 'bg-emerald-50 text-emerald-700',
  red: 'bg-red-100 text-red-700',
  amber: 'bg-amber-50 text-amber-700',
  blue: 'bg-sky-50 text-sky-700',
  violet: 'bg-violet-50 text-violet-700',
  dark: 'bg-gray-900 text-white',
}
export function Pill({ tone = 'gray', children, title }) {
  return <span title={title} className={`inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap ${PILL[tone]}`}>{children}</span>
}

export function Avatar({ profile, size = 28 }) {
  const initials = (profile?.displayName || '??').slice(0, 2).toUpperCase()
  return (
    <div
      className="rounded-full bg-graduate-radial text-white font-bold flex items-center justify-center overflow-hidden flex-shrink-0"
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.36)) }}>
      {profile?.avatarUrl
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={profile.avatarUrl} alt="" className="w-full h-full object-cover" />
        : initials}
    </div>
  )
}

/** Name + @handle; clickable when `onClick` is given (opens the user drawer). */
export function Who({ profile, sub, onClick, size = 28 }) {
  const body = (
    <>
      <Avatar profile={profile} size={size} />
      <div className="min-w-0 text-left">
        <div className="font-extrabold truncate text-[12.5px]">{profile?.displayName || '—'}</div>
        <div className="text-[10.5px] text-gray-400 truncate">{profile?.handle ? `@${profile.handle}` : ''}{sub ? ` · ${sub}` : ''}</div>
      </div>
    </>
  )
  return onClick
    ? <button type="button" onClick={onClick} className="flex items-center gap-2 min-w-0 hover:opacity-80">{body}</button>
    : <div className="flex items-center gap-2 min-w-0">{body}</div>
}

/** Account status pills used in the user list and drawer. */
export function StatusPills({ u, isVerified }) {
  const now = Date.now()
  const suspended = u.suspendedAt && (!u.suspendedUntil || new Date(u.suspendedUntil).getTime() > now)
  return (
    <div className="flex flex-wrap gap-1">
      {u.bannedAt
        ? <Pill tone="red">Banned</Pill>
        : suspended
          ? <Pill tone="amber">{u.suspendedUntil ? `Suspended until ${fmtDate(u.suspendedUntil)}` : 'Suspended'}</Pill>
          : <Pill tone="green">Active</Pill>}
      {isVerified && <Pill tone="blue">Verified</Pill>}
      {u.role === 'admin' && <Pill tone="dark">Admin</Pill>}
      {u.staffRole && <Pill tone="violet">{STAFF_ROLE_LABEL[u.staffRole]}</Pill>}
    </div>
  )
}

export function Modal({ title, onClose, children, width = 'max-w-lg' }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" onMouseDown={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div className={`relative w-full ${width} bg-white rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
          <div className="text-[14px] font-extrabold">{title}</div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-gray-700"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-extrabold text-gray-500 uppercase tracking-wider mb-1">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-gray-400 mt-1">{hint}</span>}
    </label>
  )
}

/** Day presets + custom number. */
export function DaysPicker({ value, onChange, presets = [7, 14, 30, 60, 90], allowIndefinite = false }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {presets.map((d) => (
        <button key={d} type="button" onClick={() => onChange(d)}
          className={`h-8 px-3 rounded-full text-[11.5px] font-bold border transition ${value === d ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600 hover:border-gray-400'}`}>
          {d} {d === 1 ? 'day' : 'days'}
        </button>
      ))}
      {allowIndefinite && (
        <button type="button" onClick={() => onChange(null)}
          className={`h-8 px-3 rounded-full text-[11.5px] font-bold border transition ${value === null ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600 hover:border-gray-400'}`}>
          Indefinite
        </button>
      )}
      <input type="number" min={1} max={730} value={value ?? ''} placeholder="Custom"
        onChange={(e) => onChange(e.target.value === '' ? (allowIndefinite ? null : '') : Math.max(1, Math.min(730, Number(e.target.value))))}
        className="h-8 w-24 border border-gray-200 rounded-full px-3 text-[12px] outline-none focus:border-accent" />
    </div>
  )
}
