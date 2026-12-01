// User reports → staff moderation queue (POST /api/reports). Mirrors streamia_api report.routes.ts.
import { api } from '@/lib/api-client'

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or misleading' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'nudity', label: 'Nudity or sexual content' },
  { value: 'hate', label: 'Hate speech or symbols' },
  { value: 'violence', label: 'Violence or dangerous acts' },
  { value: 'scam', label: 'Scam or fraud' },
  { value: 'other', label: 'Something else' },
]

/** targetType: 'post' | 'comment' | 'profile' */
export const reportApi = {
  create: ({ targetType, targetId, reason, details }) => api.post('/api/reports', { targetType, targetId, reason, details: details || null }),
}
