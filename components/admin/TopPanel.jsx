'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Ban, Pin, PinOff, Plus, Search, Sparkles, Trash2 } from 'lucide-react'
import { adminApi, platformApi, profileApi } from '@/lib/api-client'
import { Avatar, Btn, DaysPicker, Empty, Field, Modal, Pill, SectionCard, Spinner, Who, ago, fmtDate, fmtDateTime, inputCls } from './ui'

const WEIGHT_LABELS = {
  followers: 'New followers',
  likes: 'Likes received',
  comments: 'Comments received',
  reposts: 'Reposts received',
  posts: 'Posts written',
  views: 'Profile views',
}

/** Top = automatic ranking + team pins / exclusions / scheduled features. */
export default function TopPanel({ showToast, openUser }) {
  const [period, setPeriod] = useState('weekly')
  const [platform, setPlatform] = useState('')
  const [platforms, setPlatforms] = useState([])
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState('')
  const [featureFor, setFeatureFor] = useState(null) // profile to feature
  const [adding, setAdding] = useState(false)

  useEffect(() => { platformApi.list().then((l) => setPlatforms((l || []).filter((p) => p.category === 'major').slice(0, 6))).catch(() => setPlatforms([])) }, [])

  const load = () => {
    adminApi.top({ period, platform: platform || undefined })
      .then(setData)
      .catch((e) => { showToast(e.message || 'Failed to load Top', 'error'); setData({ items: [], featured: [], overrides: [], rules: null }) })
  }
  useEffect(() => { setData(null); load() }, [period, platform])

  const act = async (key, fn, ok) => {
    setBusy(key)
    try {
      await fn()
      if (ok) showToast(ok)
      load()
    } catch (e) {
      showToast(e.message || 'Failed', 'error')
    } finally {
      setBusy('')
    }
  }

  const board = { period, platformSlug: platform || null }
  const pinAt = (row, position) =>
    row.pinned && row.overrideId
      ? adminApi.updateTopOverride(row.overrideId, { position })
      : adminApi.createTopOverride({ kind: 'pin', profileId: row.profile.id, ...board, position })
  const exclude = (row) => {
    const note = window.prompt(`Remove ${row.profile.displayName} from every Top board? (You can undo it in the overrides list.)\nNote (optional):`)
    if (note === null) return
    act(`ex-${row.id}`, () => adminApi.createTopOverride({ kind: 'exclude', profileId: row.profile.id, period: null, platformSlug: null, note: note.trim() || null }), 'Removed from Top')
  }

  const boardName = `${period === 'weekly' ? 'Weekly' : 'Monthly'} · ${platform ? platforms.find((p) => p.slug === platform)?.name || platform : 'All platforms'}`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1">
          {['weekly', 'monthly'].map((p) => (
            <button key={p} type="button" onClick={() => setPeriod(p)}
              className={`h-8 px-3 rounded-full text-[11.5px] font-bold border ${period === p ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-500 hover:border-gray-400'}`}>
              {p === 'weekly' ? 'Weekly' : 'Monthly'}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          <button type="button" onClick={() => setPlatform('')}
            className={`h-8 px-3 rounded-full text-[11.5px] font-bold ${platform === '' ? 'bg-accent text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>All</button>
          {platforms.map((p) => (
            <button key={p.slug} type="button" onClick={() => setPlatform(p.slug)}
              className={`h-8 px-3 rounded-full text-[11.5px] font-bold ${platform === p.slug ? 'bg-accent text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>{p.name}</button>
          ))}
        </div>
        <Btn tone="dark" className="ml-auto h-9 px-4" onClick={() => setAdding(true)}><Plus className="w-3.5 h-3.5" /> Add creator</Btn>
      </div>

      {data?.featured?.length > 0 && (
        <SectionCard title="Featured now" hint="Shown above the ranking on every board.">
          <div className="flex flex-wrap gap-3 p-4">
            {data.featured.map((f) => (
              <div key={f.id} className="flex items-center gap-2 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
                <Who profile={f.profile} onClick={() => openUser(f.profile.id)} />
                <div className="text-[11px] text-gray-500">{f.note ? `${f.note} · ` : ''}{f.endsAt ? `ends ${ago(f.endsAt)}` : 'no end'}</div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      <SectionCard title={`Board — ${boardName}`} hint={`Score = weighted activity in the last ${period === 'weekly' ? '7' : '30'} days (rules below). Pinned creators hold their position; moving a creator pins them.`}>
        {!data ? <Spinner /> : data.items.length === 0 ? <Empty>No one qualifies for this board yet.</Empty> : (
          <div className="divide-y divide-gray-50">
            {data.items.map((row, i) => (
              <div key={row.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="w-8 text-center text-[13px] font-extrabold text-gray-500">#{row.rank}</div>
                <div className="flex-1 min-w-0 flex items-center gap-2">
                  <Who profile={row.profile} onClick={() => openUser(row.profile.id)} />
                  {row.pinned && <Pill tone="violet"><Pin className="w-3 h-3" />Pinned</Pill>}
                  {row.note && <span className="text-[11px] text-gray-400 truncate hidden md:inline">{row.note}</span>}
                </div>
                <div className="text-right w-16 flex-shrink-0" title={row.breakdown ? Object.entries(row.breakdown).map(([k, v]) => `${WEIGHT_LABELS[k] || k}: ${v}`).join('\n') : 'No activity in this window'}>
                  <div className="text-[13px] font-extrabold text-accent">{row.score ?? '—'}</div>
                  <div className="text-[10px] text-gray-400">score</div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <IconBtn title="Move up" disabled={i === 0 || !!busy} onClick={() => act(`up-${row.id}`, () => pinAt(row, row.rank - 1), `Pinned at #${row.rank - 1}`)}><ArrowUp className="w-3.5 h-3.5" /></IconBtn>
                  <IconBtn title="Move down" disabled={i === data.items.length - 1 || !!busy} onClick={() => act(`down-${row.id}`, () => pinAt(row, row.rank + 1), `Pinned at #${row.rank + 1}`)}><ArrowDown className="w-3.5 h-3.5" /></IconBtn>
                  {row.pinned && row.overrideId
                    ? <IconBtn title="Unpin" disabled={!!busy} onClick={() => act(`unpin-${row.id}`, () => adminApi.deleteTopOverride(row.overrideId), 'Unpinned')}><PinOff className="w-3.5 h-3.5" /></IconBtn>
                    : <IconBtn title="Pin at this position" disabled={!!busy} onClick={() => act(`pin-${row.id}`, () => pinAt(row, row.rank), `Pinned at #${row.rank}`)}><Pin className="w-3.5 h-3.5" /></IconBtn>}
                  <IconBtn title="Feature" disabled={!!busy} onClick={() => setFeatureFor(row.profile)}><Sparkles className="w-3.5 h-3.5" /></IconBtn>
                  <IconBtn title="Remove from Top" danger disabled={!!busy} onClick={() => exclude(row)}><Ban className="w-3.5 h-3.5" /></IconBtn>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <OverridesList overrides={data?.overrides} openUser={openUser} onDelete={(o) => act(`del-${o.id}`, () => adminApi.deleteTopOverride(o.id), 'Override removed')} />

      {data?.rules && <RulesEditor key={JSON.stringify(data.rules)} rules={data.rules} showToast={showToast} onSaved={load} />}

      {featureFor && (
        <Modal title={`Feature ${featureFor.displayName}`} onClose={() => setFeatureFor(null)}>
          <FeatureForm onSubmit={async (body) => {
            await act('feature', () => adminApi.createTopOverride({ kind: 'feature', profileId: featureFor.id, period: null, ...body }), 'Feature scheduled')
            setFeatureFor(null)
          }} />
        </Modal>
      )}

      {adding && (
        <Modal title="Add a creator to Top" onClose={() => setAdding(false)}>
          <AddCreator boardName={boardName} board={board} onSubmit={async (body, msg) => {
            await act('add', () => adminApi.createTopOverride(body), msg)
            setAdding(false)
          }} />
        </Modal>
      )}
    </div>
  )
}

function IconBtn({ children, danger, ...rest }) {
  return (
    <button type="button" {...rest}
      className={`w-7 h-7 rounded-full border flex items-center justify-center transition disabled:opacity-30
        ${danger ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-gray-200 text-gray-600 hover:border-gray-400'}`}>
      {children}
    </button>
  )
}

/** Feature for X days, starting now or at a date. */
function FeatureForm({ onSubmit }) {
  const [days, setDays] = useState(7)
  const [startsAt, setStartsAt] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  return (
    <div className="space-y-4">
      <Field label="For how long"><DaysPicker value={days} onChange={setDays} presets={[3, 7, 14, 30]} /></Field>
      <Field label="Starts" hint="Leave empty to start now.">
        <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputCls} />
      </Field>
      <Field label="Note (shown to staff)"><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. Creator of the week" className={inputCls} /></Field>
      <Btn tone="dark" className="h-9 px-4" loading={saving} disabled={!days}
        onClick={async () => {
          setSaving(true)
          try {
            await onSubmit({ days: Number(days), ...(startsAt ? { startsAt: new Date(startsAt).toISOString() } : {}), note: note.trim() || null })
          } finally { setSaving(false) }
        }}>
        <Sparkles className="w-3.5 h-3.5" /> Feature
      </Btn>
    </div>
  )
}

function AddCreator({ boardName, board, onSubmit }) {
  const [q, setQ] = useState('')
  const [hits, setHits] = useState([])
  const [picked, setPicked] = useState(null)
  const [mode, setMode] = useState('pin')
  const [position, setPosition] = useState(1)
  const [scope, setScope] = useState('board') // 'board' | 'both'
  const [saving, setSaving] = useState(false)
  const timer = useRef(null)

  useEffect(() => {
    clearTimeout(timer.current)
    if (q.trim().length < 2) { setHits([]); return }
    timer.current = setTimeout(() => { profileApi.search(q.trim(), 8).then((l) => setHits(l || [])).catch(() => setHits([])) }, 250)
    return () => clearTimeout(timer.current)
  }, [q])

  if (!picked) {
    return (
      <div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search creators…" className={`${inputCls} pl-8`} />
        </div>
        <div className="mt-2 divide-y divide-gray-50">
          {hits.map((p) => (
            <button key={p.id} type="button" onClick={() => setPicked(p)} className="w-full flex items-center gap-2 px-2 py-2 hover:bg-gray-50 text-left rounded-lg">
              <Avatar profile={p} size={28} />
              <div className="min-w-0">
                <div className="text-[12.5px] font-extrabold truncate">{p.displayName}</div>
                <div className="text-[10.5px] text-gray-400 truncate">@{p.handle}{p.category ? ` · ${p.category}` : ''}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Who profile={picked} />
        <button type="button" onClick={() => setPicked(null)} className="text-[11.5px] font-bold text-gray-500 hover:text-gray-800">Change</button>
      </div>
      <div className="flex gap-1">
        {[['pin', 'Pin at a position'], ['feature', 'Feature']].map(([v, l]) => (
          <button key={v} type="button" onClick={() => setMode(v)}
            className={`h-8 px-3 rounded-full text-[11.5px] font-bold border ${mode === v ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600'}`}>{l}</button>
        ))}
      </div>
      {mode === 'pin' ? (
        <>
          <Field label="Position"><input type="number" min={1} max={500} value={position} onChange={(e) => setPosition(Math.max(1, Number(e.target.value) || 1))} className={inputCls} /></Field>
          <Field label="Board">
            <select value={scope} onChange={(e) => setScope(e.target.value)} className={inputCls}>
              <option value="board">This board only ({boardName})</option>
              <option value="both">Weekly and monthly ({board.platformSlug ? 'this platform' : 'all platforms'})</option>
            </select>
          </Field>
          <Btn tone="dark" className="h-9 px-4" loading={saving}
            onClick={async () => {
              setSaving(true)
              try {
                await onSubmit({ kind: 'pin', profileId: picked.id, period: scope === 'both' ? null : board.period, platformSlug: board.platformSlug, position }, `Pinned at #${position}`)
              } finally { setSaving(false) }
            }}>
            <Pin className="w-3.5 h-3.5" /> Pin
          </Btn>
        </>
      ) : (
        <FeatureForm onSubmit={(body) => onSubmit({ kind: 'feature', profileId: picked.id, period: null, ...body }, 'Feature scheduled')} />
      )}
    </div>
  )
}

function OverridesList({ overrides, openUser, onDelete }) {
  const rows = useMemo(() => (overrides ?? []).slice().sort((a, b) => a.kind.localeCompare(b.kind) || (a.position ?? 0) - (b.position ?? 0)), [overrides])
  if (!overrides) return null
  const kindPill = { pin: ['violet', 'Pin'], exclude: ['red', 'Removed'], feature: ['amber', 'Feature'] }
  return (
    <SectionCard title="Team controls" hint="Every active and scheduled pin, removal and feature across all boards.">
      {rows.length === 0 ? <Empty>No pins, removals or features.</Empty> : (
        <div className="divide-y divide-gray-50">
          {rows.map((o) => {
            const [tone, label] = kindPill[o.kind] || ['gray', o.kind]
            const scheduled = new Date(o.startsAt).getTime() > Date.now()
            return (
              <div key={o.id} className="flex items-center gap-3 px-4 py-2.5 text-[12px]">
                <Pill tone={tone}>{label}</Pill>
                {scheduled && <Pill tone="blue">Scheduled</Pill>}
                <div className="flex-1 min-w-0"><Who profile={o.profile} onClick={() => openUser(o.profile.id)} size={24} /></div>
                <div className="text-gray-500 hidden md:block w-44 truncate">
                  {o.kind === 'feature' ? 'All boards' : `${o.period ? (o.period === 'weekly' ? 'Weekly' : 'Monthly') : 'Weekly + monthly'} · ${o.platformSlug || 'all platforms'}`}
                  {o.kind === 'pin' ? ` · #${o.position}` : ''}
                </div>
                <div className="text-gray-500 w-48 truncate" title={`${fmtDateTime(o.startsAt)} → ${o.endsAt ? fmtDateTime(o.endsAt) : 'until removed'}`}>
                  {scheduled ? `from ${fmtDate(o.startsAt)}` : 'now'}{' → '}{o.endsAt ? fmtDate(o.endsAt) : 'until removed'}
                </div>
                {o.note && <div className="text-gray-400 truncate max-w-[140px] hidden lg:block" title={o.note}>{o.note}</div>}
                <IconBtn title="Delete" danger onClick={() => onDelete(o)}><Trash2 className="w-3.5 h-3.5" /></IconBtn>
              </div>
            )
          })}
        </div>
      )}
    </SectionCard>
  )
}

function RulesEditor({ rules, showToast, onSaved }) {
  const [r, setR] = useState(rules)
  const [saving, setSaving] = useState(false)
  const num = (v) => (v === '' ? 0 : Number(v))
  const save = async () => {
    setSaving(true)
    try {
      await adminApi.saveTopRules({
        weights: Object.fromEntries(Object.entries(r.weights).map(([k, v]) => [k, num(v)])),
        premiumBoostPct: num(r.premiumBoostPct),
        excludeBots: !!r.excludeBots,
        minScore: num(r.minScore),
        size: Math.round(num(r.size)),
      })
      showToast('Ranking rules saved')
      onSaved()
    } catch (e) {
      showToast(e.message || 'Could not save rules', 'error')
    } finally {
      setSaving(false)
    }
  }
  return (
    <SectionCard title="Automatic ranking rules" hint="Points per event in the window. Premium boost adds a % to Premium members' scores.">
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {Object.keys(WEIGHT_LABELS).map((k) => (
            <Field key={k} label={WEIGHT_LABELS[k]}>
              <input type="number" min={0} step="0.5" value={r.weights[k]} onChange={(e) => setR({ ...r, weights: { ...r.weights, [k]: e.target.value } })} className={inputCls} />
            </Field>
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Field label="Premium boost %"><input type="number" min={0} max={500} value={r.premiumBoostPct} onChange={(e) => setR({ ...r, premiumBoostPct: e.target.value })} className={inputCls} /></Field>
          <Field label="Minimum score"><input type="number" min={0} value={r.minScore} onChange={(e) => setR({ ...r, minScore: e.target.value })} className={inputCls} /></Field>
          <Field label="Board size"><input type="number" min={5} max={200} value={r.size} onChange={(e) => setR({ ...r, size: e.target.value })} className={inputCls} /></Field>
        </div>
        <label className="inline-flex items-center gap-2 text-[12.5px] font-bold text-gray-700">
          <input type="checkbox" checked={!!r.excludeBots} onChange={(e) => setR({ ...r, excludeBots: e.target.checked })} /> Leave seeded bot profiles off the board
        </label>
        <div><Btn tone="dark" className="h-9 px-4" loading={saving} onClick={save}>Save rules</Btn></div>
      </div>
    </SectionCard>
  )
}
