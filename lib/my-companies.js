import { companyApi } from '@/lib/api-client'

// The companies list has no owner filter and caps `limit` at 50 (asking for
// 100 is a 400 — Manage jobs showed "no company pages" for every brand). Walk
// every page and keep the viewer's own.
export async function fetchMyCompanies(userId) {
  const mine = []
  let cursor
  do {
    const r = await companyApi.list(cursor, 50)
    mine.push(...(r?.items || []).filter((c) => c.ownerId === userId))
    cursor = r?.nextCursor || undefined
  } while (cursor)
  return mine
}
