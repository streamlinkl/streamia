// Shared helpers for the creator stream schedule (profile → Schedule tab).
// Slots come from GET /api/profiles/:id/schedule:
//   { id, dayOfWeek (0 = Monday), startTime 'HH:MM', durationMinutes, title, platform, timezone }

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export const SCHEDULE_PLATFORMS = [
  { value: 'twitch', label: 'Twitch', dot: 'bg-purple-500' },
  { value: 'kick', label: 'Kick', dot: 'bg-green-500' },
  { value: 'youtube', label: 'YouTube', dot: 'bg-red-500' },
  { value: 'tiktok', label: 'TikTok', dot: 'bg-gray-900' },
  { value: 'other', label: 'Other', dot: 'bg-gray-400' },
]

export const DURATIONS = [30, 60, 90, 120, 180, 240, 300, 360, 480]

export function formatDuration(min) {
  if (min < 60) return `${min}m`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h}h ${m}m` : `${h}h`
}

/** 'Europe/Istanbul' → 'GMT+3' (falls back to the raw zone name). */
export function shortZone(timeZone) {
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' })
      .formatToParts(new Date())
      .find((p) => p.type === 'timeZoneName')
    return part?.value || timeZone
  } catch {
    return timeZone
  }
}

export function deviceTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}
