'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import {
  Building2, Image as ImageIcon, Loader2, MapPin, X,
} from 'lucide-react'
import { postApi, profileApi, uploadFile } from '@/lib/api-client'
import { useAuthStore, useAppStore } from '@/lib/store'
import { getSocket } from '@/lib/socket'
import PremiumBadge from '@/components/PremiumBadge'
import { SkeletonPost, SkeletonProfile } from '@/components/Skeleton'
import PostCard from '@/components/feed/PostCard'
import ImageLightbox from '@/components/ImageLightbox'

// Top-level client wrapper. Receives initial posts from the server page so
// the first paint already has content; SWR takes over for subsequent updates.
export default function Feed({ initialPosts = [] }) {
  const [tag, setTag] = useState(null)
  const { data: allPosts } = useSWR(
    'feed',
    async () => (await postApi.feed(undefined, 20)).items || [],
    { fallbackData: initialPosts, revalidateOnFocus: false }
  )
  // Trending tag picked in the sidebar → the feed narrows to posts with that #tag.
  const { data: tagPosts } = useSWR(
    tag ? ['feed-tag', tag] : null,
    async () => (await postApi.feed(undefined, 20, tag)).items || [],
    { revalidateOnFocus: false }
  )
  const posts = tag ? tagPosts : allPosts
  const { profile } = useAuthStore()

  return (
    // LinkedIn scale (Lara, 25 Nov 2026): wider page, less empty space on the sides.
    <div className="max-w-[1240px] mx-auto px-3 md:px-4 py-4 md:py-6">
      <div className="grid grid-cols-1 md:grid-cols-[230px_minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)_300px] gap-4 lg:gap-6">
        {/* Left sidebar */}
        <aside className="hidden md:block space-y-4">
          <ProfileSidebar profile={profile} />
          <TrendingTags active={tag} onSelect={(t) => setTag((cur) => (cur === t ? null : t))} />
        </aside>

        {/* Feed */}
        <main className="space-y-4 min-w-0">
          {/* Mobile-only (QA #8): Live Now, then the composer, then posts. The
              profile card + trending tags stay in the desktop sidebar; the
              profile is one tap away on the avatar. */}
          <div className="md:hidden">
            <LiveNowStrip />
          </div>
          <Composer />
          {tag && (
            <div className="flex items-center justify-between bg-accent-lt border border-accent/20 rounded-xl px-4 py-2.5">
              <span className="text-[13px] font-bold text-gray-700">Posts tagged <span className="text-accent">#{tag}</span></span>
              <button onClick={() => setTag(null)} className="inline-flex items-center gap-1 text-[12px] font-bold text-gray-500 hover:text-gray-800 transition">
                <X className="w-3.5 h-3.5" strokeWidth={2.5} /> Clear
              </button>
            </div>
          )}
          {!posts
            ? Array(4).fill(0).map((_, i) => <SkeletonPost key={i} />)
            : posts.length === 0
              ? (
                <div className="bg-white border border-gray-200 rounded-xl p-12 text-center text-gray-500 text-sm font-bold">{tag ? `No recent posts tagged #${tag}.` : 'No posts yet — be the first.'}</div>
              )
              : posts.map((post) => <PostCard key={post.id} post={post} />)
          }
        </main>

        {/* Right sidebar */}
        <aside className="hidden lg:block space-y-4 self-start sticky top-[84px]">
          <LiveNowSidebar />
        </aside>
      </div>
    </div>
  )
}

// ── Composer ──
function Composer() {
  const { showToast } = useAppStore()
  const { profile } = useAuthStore()
  const [content, setContent] = useState('')
  const [mediaUrl, setMediaUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState(false)
  const inputRef = useRef(null)

  const pickImage = () => inputRef.current?.click()

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadFile({ file, kind: 'post' })
      setMediaUrl(url)
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error')
    } finally {
      setUploading(false)
    }
  }

  const handlePost = async () => {
    if (!content.trim() && !mediaUrl) return
    setLoading(true)
    try {
      const created = await postApi.create({ content: content.trim() || ' ', mediaUrl: mediaUrl || null, postType: mediaUrl ? 'clip' : 'text' })
      setContent(''); setMediaUrl('')
      // Images are scanned first; a borderline one waits for the moderation team.
      showToast(created?.moderation?.status === 'pending' ? 'Posted — your image is being reviewed and will appear once approved.' : 'Posted')
      // Optimistically reload the feed
      const { mutate } = await import('swr')
      mutate('feed')
    } catch (err) {
      showToast(err.message || 'Could not post', 'error')
    } finally {
      setLoading(false)
    }
  }

  const initials = profile?.displayName?.slice(0, 2).toUpperCase() || '??'

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4">
      <div className="flex gap-3 items-start mb-3">
        <div className="w-12 h-12 rounded-full bg-graduate-radial flex items-center justify-center text-white font-bold text-[15px] flex-shrink-0 overflow-hidden">
          {profile?.avatarUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={profile.avatarUrl} alt="" className="w-full h-full object-cover" />
            : initials}
        </div>
        <div className="flex-1">
          <textarea
            className="w-full min-h-[48px] max-h-40 bg-bg border border-gray-200 rounded-3xl px-4 py-3 text-[15px] outline-none focus:bg-white focus:border-accent transition resize-none"
            placeholder="Share something with the community…"
            value={content}
            rows={1}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && !e.metaKey && (e.preventDefault(), handlePost())}
          />
          {mediaUrl && (
            <div className="mt-2 relative inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <button type="button" onClick={() => setPreview(true)} aria-label="Preview image" className="block cursor-zoom-in">
                <img src={mediaUrl} alt="Attached" className="max-h-48 rounded-xl border border-gray-200" />
              </button>
              <button type="button" onClick={() => setMediaUrl('')}
                className="absolute top-1 right-1 w-6 h-6 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center transition"
                aria-label="Remove image">
                <X className="w-3.5 h-3.5" strokeWidth={2.5} />
              </button>
              {preview && <ImageLightbox src={mediaUrl} alt="Attached image" onClose={() => setPreview(false)} />}
            </div>
          )}
        </div>
      </div>
      <div className="flex justify-between items-center">
        <button type="button" onClick={pickImage} disabled={uploading}
          className="inline-flex items-center gap-2 px-3 py-2 text-[14px] text-gray-600 hover:text-accent font-semibold transition rounded-full hover:bg-accent-lt disabled:opacity-50">
          {uploading
            ? <><Loader2 className="w-5 h-5 animate-spin" strokeWidth={2.25} /> Uploading…</>
            : <><ImageIcon className="w-5 h-5" strokeWidth={2.25} /> Add image</>}
        </button>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={onFile} />
        <button onClick={handlePost} disabled={(!content.trim() && !mediaUrl) || loading}
          className="px-6 py-2 btn-gradient text-white text-[14px] font-bold rounded-full transition disabled:opacity-50 flex items-center gap-2">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2.5} /> : null}
          Post
        </button>
      </div>
    </div>
  )
}


// ── Sidebar widgets ──
function ProfileSidebar({ profile }) {
  if (!profile) return <SkeletonProfile />
  const initials = profile.displayName?.slice(0, 2).toUpperCase() || '??'
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
      <Link href="/profile" aria-label="My profile" className="block">
        {profile.bannerUrl
          ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.bannerUrl} alt="" className="h-[84px] w-full object-cover" />
          )
          : <div className="h-[84px] bg-aurora opacity-70" />}
      </Link>
      <div className="px-4 pb-4">
        {/* ~135px photo overlapping the banner (LinkedIn-style card). */}
        <Link href="/profile" aria-label="My profile"
          className="block w-[124px] h-[124px] xl:w-[132px] xl:h-[132px] rounded-full bg-graduate-radial border-4 border-white -mt-[62px] xl:-mt-[66px] items-center justify-center text-white font-extrabold text-[34px] overflow-hidden mb-3 shadow-sm">
          {profile.avatarUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={profile.avatarUrl} alt="" className="w-full h-full object-cover" />
            : <span className="w-full h-full flex items-center justify-center">{initials}</span>}
        </Link>
        <Link href="/profile" className="font-extrabold text-[18px] leading-tight flex items-center gap-1.5 min-w-0 hover:underline">
          <span className="truncate">{profile.displayName}</span>
          {profile.isVerified && <PremiumBadge size={15} />}
        </Link>
        {profile.headline && <div className="text-[14px] text-gray-800 mt-1 leading-snug">{profile.headline}</div>}
        {profile.location && (
          <div className="text-[13px] text-gray-500 mt-1 flex items-center gap-1 min-w-0">
            <MapPin className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={2.25} />
            <span className="truncate">{profile.location}</span>
          </div>
        )}
        {profile.affiliation && (
          <div className="mt-2.5 flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-md bg-accent-lt text-accent flex items-center justify-center flex-shrink-0">
              <Building2 className="w-4 h-4" strokeWidth={2.25} />
            </span>
            <span className="text-[14px] font-bold text-gray-800 truncate">{profile.affiliation}</span>
          </div>
        )}
        {!profile.headline && !profile.affiliation && (
          <div className="text-[13px] text-gray-400 mt-1">@{profile.handle}{profile.category && ` · ${profile.category}`}</div>
        )}
        <div className="flex justify-between text-center border-t border-gray-100 pt-3 mt-4">
          {[['Connections', profile.connectionsCount || 0], ['Followers', profile.followersCount || 0]].map(([k, v]) => (
            <div key={k}>
              <div className="text-[17px] font-extrabold text-accent">{v}</div>
              <div className="text-[12px] text-gray-500">{k}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// Most-used #hashtags of the last 7 days (GET /api/posts/trending-tags).
function TrendingTags({ active, onSelect }) {
  const { data } = useSWR('trending-tags', () => postApi.trendingTags(8), { refreshInterval: 5 * 60_000, revalidateOnFocus: false })
  const tags = data?.items ?? null
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4">
      <div className="text-[13px] font-extrabold text-gray-500 uppercase tracking-wider mb-3">Trending Tags</div>
      {!tags ? (
        <div className="text-[11.5px] text-gray-400">Loading…</div>
      ) : tags.length === 0 ? (
        <div className="text-[11.5px] text-gray-400">No trending tags yet — add a #tag to your post.</div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {tags.map(({ tag, posts }) => (
            <button key={tag} onClick={() => onSelect(tag)} title={`${posts} post${posts === 1 ? '' : 's'} this week`}
              className={`text-[13px] font-bold px-3 py-1 rounded-full transition ${active === tag ? 'bg-accent text-white' : 'text-accent bg-accent-lt hover:bg-accent hover:text-white'}`}>
              #{tag}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function LiveNowSidebar() {
  const { data: live } = useSWR('live-now', () => profileApi.liveNow(8), { refreshInterval: 60_000 })
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
        <div className="w-2 h-2 bg-live rounded-full animate-pulse" />
        <span className="text-[14px] font-extrabold">Live Now</span>
      </div>
      {!live ? (
        <div className="px-4 py-6 text-center text-[11.5px] text-gray-400">Loading…</div>
      ) : live.length === 0 ? (
        <div className="px-4 py-6 text-center text-[11.5px] text-gray-400">No streamers live right now</div>
      ) : (
        live.map((s) => {
          const initials = (s.displayName || '??').slice(0, 2).toUpperCase()
          const Inner = (
            <>
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-live to-red-400 flex items-center justify-center text-white font-bold text-xs overflow-hidden flex-shrink-0">
                {s.avatarUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={s.avatarUrl} alt="" className="w-full h-full object-cover" />
                  : initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-bold flex items-center gap-1 min-w-0">
                  <span className="truncate">{s.displayName}</span>
                  {s.isVerified && <PremiumBadge size={12} />}
                </div>
                <div className="text-[12px] text-gray-400 truncate">@{s.handle}{s.category ? ` · ${s.category}` : ''}</div>
              </div>
              <div className="w-1.5 h-1.5 bg-live rounded-full flex-shrink-0" />
            </>
          )
          return s.liveStreamUrl ? (
            <a key={s.id} href={s.liveStreamUrl} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition">{Inner}</a>
          ) : (
            <Link key={s.id} href={`/profile/${s.id}`}
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition">{Inner}</Link>
          )
        })
      )}
    </div>
  )
}

// Compact horizontal Live-Now strip for the mobile feed (matches the app).
// Shares the 'live-now' SWR cache with LiveNowSidebar, so no extra fetch.
function LiveNowStrip() {
  const { data: live } = useSWR('live-now', () => profileApi.liveNow(8), { refreshInterval: 60_000 })
  if (!live || live.length === 0) return null
  return (
    <div>
      <div className="flex items-center gap-2 mb-2 px-1">
        <div className="w-2 h-2 bg-live rounded-full animate-pulse" />
        <span className="text-[12px] font-extrabold uppercase tracking-wider text-gray-500">Live Now</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-3 px-3">
        {live.map((s) => {
          const initials = (s.displayName || '??').slice(0, 2).toUpperCase()
          const card = (
            <div className="flex-shrink-0 w-28 bg-white border border-gray-200 rounded-xl shadow-sm p-3 text-center">
              <div className="w-11 h-11 mx-auto rounded-xl bg-gradient-to-br from-live to-red-400 flex items-center justify-center text-white font-bold text-sm overflow-hidden mb-2">
                {s.avatarUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={s.avatarUrl} alt="" className="w-full h-full object-cover" />
                  : initials}
              </div>
              <div className="text-[12px] font-extrabold flex items-center justify-center gap-1 min-w-0">
                <span className="w-1.5 h-1.5 bg-live rounded-full flex-shrink-0" />
                <span className="truncate">{s.displayName}</span>
                {s.isVerified && <PremiumBadge size={10} />}
              </div>
              <div className="text-[10.5px] text-gray-400 truncate">{s.category || '—'}</div>
            </div>
          )
          return s.liveStreamUrl ? (
            <a key={s.id} href={s.liveStreamUrl} target="_blank" rel="noopener noreferrer">{card}</a>
          ) : (
            <Link key={s.id} href={`/profile/${s.id}`}>{card}</Link>
          )
        })}
      </div>
    </div>
  )
}
