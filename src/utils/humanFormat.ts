export type BadgeTone =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'dark'
  | 'light'

const STATUS_MAP: Record<string, { label: string; variant: BadgeTone }> = {
  // Orders
  pending: { label: 'Pending', variant: 'warning' },
  pending_payment: { label: 'Waiting for payment', variant: 'warning' },
  confirmed: { label: 'Confirmed', variant: 'info' },
  processing: { label: 'Preparing', variant: 'primary' },
  preparing: { label: 'Preparing', variant: 'primary' },
  ready: { label: 'Ready for pickup', variant: 'info' },
  shipped: { label: 'Out for delivery', variant: 'primary' },
  in_transit: { label: 'On the way', variant: 'primary' },
  en_route: { label: 'On the way', variant: 'primary' },
  out_for_delivery: { label: 'Out for delivery', variant: 'primary' },
  delivered: { label: 'Delivered', variant: 'success' },
  completed: { label: 'Completed', variant: 'success' },
  complete: { label: 'Completed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
  canceled: { label: 'Cancelled', variant: 'danger' },
  refunded: { label: 'Refunded', variant: 'secondary' },
  failed: { label: 'Failed', variant: 'danger' },

  // Payments
  paid: { label: 'Paid', variant: 'success' },
  partial: { label: 'Partially paid', variant: 'warning' },
  unpaid: { label: 'Unpaid', variant: 'warning' },

  // Group Orders & Disputes
  open: { label: 'Open', variant: 'success' },
  locked: { label: 'Locked', variant: 'info' },
  placed: { label: 'Order placed', variant: 'primary' },
  under_review: { label: 'Under review', variant: 'warning' },
  resolved: { label: 'Resolved', variant: 'success' },
  closed: { label: 'Closed', variant: 'secondary' },

  // Drivers / Verification / Accounts
  active: { label: 'Active', variant: 'success' },
  online: { label: 'Online', variant: 'success' },
  offline: { label: 'Offline', variant: 'secondary' },
  inactive: { label: 'Inactive', variant: 'secondary' },
  verified: { label: 'Verified', variant: 'success' },
  approved: { label: 'Approved', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
  suspended: { label: 'Suspended', variant: 'danger' },
  banned: { label: 'Banned', variant: 'danger' },

  // Fleet & Dispatch
  planned: { label: 'Planned', variant: 'info' },
  dispatched: { label: 'Dispatched', variant: 'primary' },
  assigned: { label: 'Assigned', variant: 'info' },
  ev_tricycle_batch: { label: 'EV Tricycle (Batch)', variant: 'success' },
  ev_bike_express: { label: 'EV Bike (Express)', variant: 'info' },
  organic: { label: 'Partner Rider', variant: 'secondary' },
}

export function humanizeStatus(raw: unknown): { label: string; variant: BadgeTone } {
  const key = String(raw ?? '').trim().toLowerCase()
  if (!key) return { label: 'Unknown', variant: 'secondary' }
  if (STATUS_MAP[key]) return STATUS_MAP[key]
  const nice = key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
  return { label: nice, variant: 'secondary' }
}

export function formatExactDateTime(raw: unknown): string {
  if (!raw) return '—'
  const dt = new Date(String(raw))
  if (Number.isNaN(dt.getTime())) return String(raw)
  return dt.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatRelativeTime(raw: unknown): string {
  if (!raw) return '—'
  const dt = new Date(String(raw))
  if (Number.isNaN(dt.getTime())) return String(raw)
  const diffSec = Math.round((Date.now() - dt.getTime()) / 1000)

  // Future timestamps (e.g. cutoff times)
  if (diffSec < -45) {
    const abs = Math.abs(diffSec)
    if (abs < 3600) return `in ${Math.max(1, Math.round(abs / 60))}m`
    if (abs < 86400) return `in ${Math.round(abs / 3600)}h`
    return `in ${Math.round(abs / 86400)}d`
  }

  if (diffSec < 45) return 'Just now'
  if (diffSec < 3600) return `${Math.round(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.round(diffSec / 3600)}h ago`
  if (diffSec < 172800) return 'Yesterday'
  if (diffSec < 604800) return `${Math.round(diffSec / 86400)}d ago`
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: dt.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
}

export function formatCountdown(seconds?: number | null): string {
  const s = Number(seconds ?? 0)
  if (!Number.isFinite(s) || s <= 0) return 'Closed'
  if (s < 60) return `${Math.floor(s)}s left`
  if (s < 3600) return `${Math.floor(s / 60)}m left`
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return m > 0 ? `${h}h ${m}m left` : `${h}h left`
}

export function formatTzs(raw: unknown): string {
  if (raw == null || raw === '') return '—'
  const n = Number(raw)
  if (!Number.isFinite(n)) return '—'
  return new Intl.NumberFormat('en-TZ', {
    style: 'currency',
    currency: 'TZS',
    maximumFractionDigits: 0,
  }).format(n)
}

export function formatStoreName(raw: unknown): string {
  const s = String(raw ?? '').trim()
  if (!s) return 'KkooApp Store'
  const lower = s.toLowerCase()
  if (lower === 'kkoostore' || lower === 'admin' || lower === 'kkooapp') {
    return 'KkooApp Store'
  }
  return s
}

export function formatPaymentMethod(raw: unknown): string {
  const code = String(raw ?? '').trim().toLowerCase()
  const map: Record<string, string> = {
    selcom: 'Selcom (Mobile / Card)',
    mpesa: 'M-Pesa',
    tigo_pesa: 'Mixx by Yas',
    mixx: 'Mixx by Yas',
    airtel_money: 'Airtel Money',
    mobile_money: 'Mobile Money',
    cash: 'Cash on delivery',
    pay_on_delivery: 'Pay on delivery',
    wallet: 'KkooApp Wallet',
    card: 'Card',
  }
  if (!code) return '—'
  return map[code] || code.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
