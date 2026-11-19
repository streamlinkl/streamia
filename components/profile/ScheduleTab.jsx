'use client'
import { useState } from 'react'
import useSWR from 'swr'
import { CalendarDays, Clock, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { profileApi } from '@/lib/api-client'
import { useAppStore } from '@/lib/store'
import { DAYS, DURATIONS, SCHEDULE_PLATFORMS, deviceTimeZone, formatDuration, shortZone } from '@/lib/schedule'

const MAX_SLOTS = 21
const dotFor = (p) => SCHEDULE_PLATFORMS.find((x) => x.value === p)?.dot || 'bg-gray-400'
const labelFor = (p) => SCHEDULE_PLATFORMS.find((x) => x.value === p)?.label || p

/** Profile → Schedule tab: the creator's weekly stream schedule; editable on the own profile. */
export default function ScheduleTab({ profileId, isOwn }) {
  const { showToast } = useAppStore()
  const { data, error, mutate } = useSWR(profileId ? ['schedule', profileId] : null, () => profileApi.schedule(profileId))
  const [editing, setEditing] = useState(null) // draft rows while editing
  const [saving, setSaving] = useState(false)
  const slots = data?.items ?? null

  const startEdit = () =>
    setEditing(
      (slots?.length ? slots : [{ dayOfWeek: 0, startTime: '20:00', durationMinutes: 180, title: '', platform: 'twitch' }]).map((s) => ({
        dayOfWeek: s.dayOfWeek, startTime: s.startTime, durationMinutes: s.durationMinutes, title: s.title, platform: s.platform || 'twitch',
      })),
    )
  const setRow = (i, patch) => setEditing((rows) => rows.map((r, x) => (x === i ? { ...r, ...patch } : r)))

  const save = async () => {
    if (editing.some((r) => !r.title.trim())) return showToast('Every slot needs a title', 'error')
    setSaving(true)
    try {
      const tz = deviceTimeZone()
      const saved = await profileApi.saveSchedule(editing.map((r) => ({ ...r, title: r.title.trim(), timezone: tz })))
      await mutate(saved, { revalidate: false })
      setEditing(null)
      showToast('Schedule saved')
    } catch (e) {
      showToast(e.message || 'Could not save the schedule', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (editing) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-[15px]">Edit stream schedule</h3>
          <span className="text-[11.5px] text-gray-400">Times in your time zone ({shortZone(deviceTimeZone())})</span>
        </div>
        {editing.map((r, i) => (
          <div key={i} className="grid grid-cols-2 sm:grid-cols-[130px_100px_100px_1fr_120px_36px] gap-2 items-center p-3 border border-gray-200 rounded-xl">
            <select value={r.dayOfWeek} onChange={(e) => setRow(i, { dayOfWeek: Number(e.target.value) })} aria-label="Day"
              className="h-9 border border-gray-200 rounded-lg px-2 text-[12.5px] outline-none focus:border-accent bg-white">
              {DAYS.map((d, x) => <option key={d} value={x}>{d}</option>)}
            </select>
            <input type="time" value={r.startTime} onChange={(e) => setRow(i, { startTime: e.target.value })} aria-label="Start time"
              className="h-9 border border-gray-200 rounded-lg px-2 text-[12.5px] outline-none focus:border-accent" />
            <select value={r.durationMinutes} onChange={(e) => setRow(i, { durationMinutes: Number(e.target.value) })} aria-label="Duration"
              className="h-9 border border-gray-200 rounded-lg px-2 text-[12.5px] outline-none focus:border-accent bg-white">
              {DURATIONS.map((d) => <option key={d} value={d}>{formatDuration(d)}</option>)}
            </select>
            <input value={r.title} onChange={(e) => setRow(i, { title: e.target.value })} maxLength={120} placeholder="e.g. Valorant Ranked"
              className="h-9 border border-gray-200 rounded-lg px-3 text-[12.5px] outline-none focus:border-accent col-span-2 sm:col-span-1" />
            <select value={r.platform} onChange={(e) => setRow(i, { platform: e.target.value })} aria-label="Platform"
              className="h-9 border border-gray-200 rounded-lg px-2 text-[12.5px] outline-none focus:border-accent bg-white">
              {SCHEDULE_PLATFORMS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
            <button onClick={() => setEditing((rows) => rows.filter((_, x) => x !== i))} aria-label="Remove slot"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition justify-self-end">
              <Trash2 className="w-4 h-4" strokeWidth={2.25} />
            </button>
          </div>
        ))}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button onClick={() => setEditing((rows) => [...rows, { dayOfWeek: 0, startTime: '20:00', durationMinutes: 180, title: '', platform: 'twitch' }])}
            disabled={editing.length >= MAX_SLOTS}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[12.5px] font-bold text-accent hover:bg-accent-lt transition disabled:opacity-40">
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} /> Add slot
          </button>
          <div className="flex gap-2">
            <button onClick={() => setEditing(null)} className="px-4 py-2 border border-gray-200 rounded-full text-[12.5px] font-bold text-gray-500 hover:border-gray-400 transition">Cancel</button>
            <button onClick={save} disabled={saving} className="px-5 py-2 btn-gradient text-white rounded-full text-[12.5px] font-bold inline-flex items-center gap-2 disabled:opacity-60">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save schedule
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-extrabold text-[15px]">Stream Schedule</h3>
        {isOwn && slots?.length > 0 && (
          <button onClick={startEdit} className="inline-flex items-center gap-1 text-[12px] font-bold text-gray-500 hover:text-gray-900 transition">
            <Pencil className="w-3 h-3" strokeWidth={2.5} /> Edit
          </button>
        )}
      </div>
      {error ? (
        <div className="text-center py-10 text-[13px] text-gray-400">Could not load the schedule. <button onClick={() => mutate()} className="text-accent font-bold">Retry</button></div>
      ) : !slots ? (
        <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 text-accent animate-spin" /></div>
      ) : slots.length === 0 ? (
        <div className="text-center py-10">
          <CalendarDays className="w-8 h-8 text-gray-300 mx-auto mb-3" strokeWidth={1.75} />
          <div className="font-bold text-gray-600">{isOwn ? 'Add your weekly stream schedule' : 'No schedule yet'}</div>
          {isOwn && (
            <>
              <div className="text-[12.5px] text-gray-400 mt-1 mb-4">Let fans and brands know when you go live.</div>
              <button onClick={startEdit} className="px-5 py-2 btn-gradient text-white rounded-full text-[13px] font-bold">Add schedule</button>
            </>
          )}
        </div>
      ) : (
        slots.map((s) => (
          <div key={s.id} className="flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:border-accent hover:bg-accent-lt transition">
            <div className="text-center w-16 flex-shrink-0">
              <div className="text-[11px] font-extrabold text-accent uppercase">{DAYS[s.dayOfWeek]?.slice(0, 3)}</div>
              <div className="text-[12.5px] font-bold text-gray-700">{s.startTime}</div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13.5px] font-bold truncate">{s.title}</div>
              <div className="flex items-center gap-1.5 text-[11.5px] text-gray-400 mt-0.5">
                {s.platform && <span className={`inline-block w-1.5 h-1.5 rounded-full ${dotFor(s.platform)}`} />}
                {s.platform && <span>{labelFor(s.platform)}</span>}
                <span>· {shortZone(s.timezone)}</span>
              </div>
            </div>
            <div className="inline-flex items-center gap-1 text-[11px] text-gray-400">
              <Clock className="w-3 h-3" strokeWidth={2.5} /> {formatDuration(s.durationMinutes)}
            </div>
          </div>
        ))
      )}
    </div>
  )
}
