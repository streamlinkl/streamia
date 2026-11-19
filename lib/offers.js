// Brand → creator offers (/offers). Mirrors streamia_api offer.service.ts.

export const OFFER_TYPES = ['Sponsored Stream', 'Brand Ambassador', 'Product Review', 'Event Coverage', 'Long-term Deal', 'Affiliate Program']
export const OFFER_PERIODS = ['per stream', 'per video', 'per month', 'per event', 'one-time']

export const STATUS_META = {
  pending:   { label: 'Pending',   cls: 'bg-amber-50 text-amber-700' },
  accepted:  { label: 'Active',    cls: 'bg-green-50 text-green-700' },
  completed: { label: 'Completed', cls: 'bg-blue-50 text-blue-700' },
  declined:  { label: 'Declined',  cls: 'bg-gray-100 text-gray-500' },
  withdrawn: { label: 'Withdrawn', cls: 'bg-gray-100 text-gray-500' },
  expired:   { label: 'Expired',   cls: 'bg-gray-100 text-gray-500' },
}

export const offerStatus = (o) => (o.isExpired ? 'expired' : o.status)

export function formatAmount(amount, currency = 'usd') {
  if (amount == null) return 'Negotiable'
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase(), maximumFractionDigits: 0 }).format(amount)
  } catch {
    return `$${amount}`
  }
}

/** "3 days left" / "Due today" / null. `deadline` is YYYY-MM-DD. */
export function deadlineLabel(deadline) {
  if (!deadline) return null
  const end = new Date(`${deadline}T23:59:59`)
  const days = Math.ceil((end.getTime() - Date.now()) / 86_400_000)
  if (days < 0) return 'Deadline passed'
  if (days <= 1) return 'Due today'
  return `${days} days left`
}
