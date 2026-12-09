import { i18n } from '@/i18n'

export type BadgeTone =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'dark'
  | 'light'

type LangCode = 'en' | 'sw' | 'fr'

function currentLang(): LangCode {
  // Reading i18n.global.locale.value creates Vue reactive dependency automatically.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const loc = (i18n.global as any).locale
  const raw = typeof loc === 'object' && loc && 'value' in loc ? String(loc.value) : String(loc ?? 'en')
  if (raw === 'sw' || raw === 'fr') return raw
  return 'en'
}

function intlLocale(): string {
  const l = currentLang()
  if (l === 'sw') return 'sw-TZ'
  if (l === 'fr') return 'fr-FR'
  return 'en-US'
}

const STATUS_MAP: Record<string, { en: string; sw: string; fr: string; variant: BadgeTone }> = {
  // Orders
  pending: { en: 'Pending', sw: 'Inasubiri', fr: 'En attente', variant: 'warning' },
  pending_payment: { en: 'Waiting for payment', sw: 'Inasubiri malipo', fr: 'En attente de paiement', variant: 'warning' },
  confirmed: { en: 'Confirmed', sw: 'Imethibitishwa', fr: 'Confirmé', variant: 'info' },
  processing: { en: 'Preparing', sw: 'Inaandaliwa', fr: 'En préparation', variant: 'primary' },
  preparing: { en: 'Preparing', sw: 'Inaandaliwa', fr: 'En préparation', variant: 'primary' },
  ready: { en: 'Ready for pickup', sw: 'Tayari kuchukuliwa', fr: 'Prêt à récupérer', variant: 'info' },
  shipped: { en: 'Out for delivery', sw: 'Njiani kufikishwa', fr: 'En cours de livraison', variant: 'primary' },
  in_transit: { en: 'On the way', sw: 'Njiani', fr: 'En route', variant: 'primary' },
  en_route: { en: 'On the way', sw: 'Njiani', fr: 'En route', variant: 'primary' },
  out_for_delivery: { en: 'Out for delivery', sw: 'Njiani kufikishwa', fr: 'En cours de livraison', variant: 'primary' },
  delivered: { en: 'Delivered', sw: 'Imefikishwa', fr: 'Livré', variant: 'success' },
  completed: { en: 'Completed', sw: 'Imekamilika', fr: 'Terminé', variant: 'success' },
  complete: { en: 'Completed', sw: 'Imekamilika', fr: 'Terminé', variant: 'success' },
  cancelled: { en: 'Cancelled', sw: 'Imeghairiwa', fr: 'Annulé', variant: 'danger' },
  canceled: { en: 'Cancelled', sw: 'Imeghairiwa', fr: 'Annulé', variant: 'danger' },
  refunded: { en: 'Refunded', sw: 'Imerudishwa pesa', fr: 'Remboursé', variant: 'secondary' },
  failed: { en: 'Failed', sw: 'Imeshindikana', fr: 'Échoué', variant: 'danger' },

  // Payments & Splits
  paid: { en: 'Paid', sw: 'Imelipwa', fr: 'Payé', variant: 'success' },
  partial: { en: 'Partially paid', sw: 'Imelipwa sehemu', fr: 'Partiellement payé', variant: 'warning' },
  partially_paid: { en: 'Partially paid', sw: 'Imelipwa sehemu', fr: 'Partiellement payé', variant: 'warning' },
  unpaid: { en: 'Unpaid', sw: 'Haijalipwa', fr: 'Impayé', variant: 'warning' },

  // Group Orders, Events & Disputes
  open: { en: 'Open', sw: 'Wazi', fr: 'Ouvert', variant: 'success' },
  locked: { en: 'Locked', sw: 'Imefungwa', fr: 'Verrouillé', variant: 'info' },
  placed: { en: 'Order placed', sw: 'Oda imewekwa', fr: 'Commande passée', variant: 'primary' },
  under_review: { en: 'Under review', sw: 'Inakaguliwa', fr: 'En révision', variant: 'warning' },
  resolved: { en: 'Resolved', sw: 'Imetatuliwa', fr: 'Résolu', variant: 'success' },
  closed: { en: 'Closed', sw: 'Imefungwa', fr: 'Fermé', variant: 'secondary' },
  published: { en: 'Published', sw: 'Imechapishwa', fr: 'Publié', variant: 'success' },
  draft: { en: 'Draft', sw: 'Rasimu', fr: 'Brouillon', variant: 'secondary' },
  expired: { en: 'Expired', sw: 'Imeisha muda', fr: 'Expiré', variant: 'danger' },

  // Drivers / Verification / Accounts
  active: { en: 'Active', sw: 'Hai', fr: 'Actif', variant: 'success' },
  online: { en: 'Online', sw: 'Mtandaoni', fr: 'En ligne', variant: 'success' },
  offline: { en: 'Offline', sw: 'Nje ya mtandao', fr: 'Hors ligne', variant: 'secondary' },
  inactive: { en: 'Inactive', sw: 'Haifanyi kazi', fr: 'Inactif', variant: 'secondary' },
  verified: { en: 'Verified', sw: 'Imethibitishwa', fr: 'Vérifié', variant: 'success' },
  approved: { en: 'Approved', sw: 'Imeidhinishwa', fr: 'Approuvé', variant: 'success' },
  rejected: { en: 'Rejected', sw: 'Imekataliwa', fr: 'Rejeté', variant: 'danger' },
  suspended: { en: 'Suspended', sw: 'Imesimamishwa', fr: 'Suspendu', variant: 'danger' },
  banned: { en: 'Banned', sw: 'Imepigwa marufuku', fr: 'Banni', variant: 'danger' },

  // Fleet & Dispatch
  planned: { en: 'Planned', sw: 'Imepangwa', fr: 'Planifié', variant: 'info' },
  dispatched: { en: 'Dispatched', sw: 'Imetumwa', fr: 'Expédié', variant: 'primary' },
  assigned: { en: 'Assigned', sw: 'Amepangiwa', fr: 'Assigné', variant: 'info' },
  ev_tricycle_batch: { en: 'EV Tricycle (Batch)', sw: 'Bajaj ya Umeme (Kundi)', fr: 'Tricycle EV (Lot)', variant: 'success' },
  ev_bike_express: { en: 'EV Bike (Express)', sw: 'Pikipiki ya Umeme (Haraka)', fr: 'Moto EV (Express)', variant: 'info' },
  organic: { en: 'Partner Rider', sw: 'Dereva Mshirika', fr: 'Livreur partenaire', variant: 'secondary' },
}

export function humanizeStatus(raw: unknown): { label: string; variant: BadgeTone } {
  const lang = currentLang()
  const key = String(raw ?? '').trim().toLowerCase()
  if (!key) {
    return {
      label: lang === 'sw' ? 'Haijulikani' : lang === 'fr' ? 'Inconnu' : 'Unknown',
      variant: 'secondary',
    }
  }
  const hit = STATUS_MAP[key]
  if (hit) return { label: hit[lang], variant: hit.variant }
  const nice = key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
  return { label: nice, variant: 'secondary' }
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/

export function looksLikeIsoDate(raw: unknown): boolean {
  if (typeof raw !== 'string') return false
  const s = raw.trim()
  if (!ISO_DATE_RE.test(s)) return false
  return !Number.isNaN(new Date(s).getTime())
}

function sameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function formatClock(dt: Date): string {
  return dt.toLocaleTimeString(intlLocale(), {
    hour: 'numeric',
    minute: '2-digit',
  })
}

const DAY_LABELS: Record<LangCode, { today: string; yesterday: string; tomorrow: string; justNow: string; closed: string }> = {
  en: { today: 'Today', yesterday: 'Yesterday', tomorrow: 'Tomorrow', justNow: 'Just now', closed: 'Closed' },
  sw: { today: 'Leo', yesterday: 'Jana', tomorrow: 'Kesho', justNow: 'Sasa hivi', closed: 'Imefungwa' },
  fr: { today: 'Aujourd’hui', yesterday: 'Hier', tomorrow: 'Demain', justNow: 'À l’instant', closed: 'Fermé' },
}

export function formatExactDateTime(raw: unknown): string {
  if (!raw) return '—'
  const dt = new Date(String(raw))
  if (Number.isNaN(dt.getTime())) return String(raw)
  const datePart = dt.toLocaleDateString(intlLocale(), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
  return `${datePart} · ${formatClock(dt)}`
}

export function formatHumanDate(raw: unknown): string {
  if (!raw) return '—'
  const dt = new Date(String(raw))
  if (Number.isNaN(dt.getTime())) return String(raw)
  const lang = currentLang()
  const labels = DAY_LABELS[lang]
  const now = new Date()
  if (sameCalendarDay(dt, now)) return labels.today
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (sameCalendarDay(dt, yesterday)) return labels.yesterday
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  if (sameCalendarDay(dt, tomorrow)) return labels.tomorrow
  const sameYear = dt.getFullYear() === now.getFullYear()
  return dt.toLocaleDateString(intlLocale(), {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

export function formatHumanDateTime(raw: unknown): string {
  if (!raw) return '—'
  const dt = new Date(String(raw))
  if (Number.isNaN(dt.getTime())) return String(raw)
  const lang = currentLang()
  const labels = DAY_LABELS[lang]
  const now = new Date()
  const timeStr = formatClock(dt)
  if (sameCalendarDay(dt, now)) return `${labels.today}, ${timeStr}`
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (sameCalendarDay(dt, yesterday)) return `${labels.yesterday}, ${timeStr}`
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)
  if (sameCalendarDay(dt, tomorrow)) return `${labels.tomorrow}, ${timeStr}`
  const sameYear = dt.getFullYear() === now.getFullYear()
  const datePart = dt.toLocaleDateString(intlLocale(), {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
  return `${datePart} · ${timeStr}`
}

export function formatRelativeTime(raw: unknown): string {
  if (!raw) return '—'
  const dt = new Date(String(raw))
  if (Number.isNaN(dt.getTime())) return String(raw)
  const lang = currentLang()
  const labels = DAY_LABELS[lang]
  const diffSec = Math.round((Date.now() - dt.getTime()) / 1000)

  if (diffSec < -45) {
    const abs = Math.abs(diffSec)
    if (abs < 3600) {
      const m = Math.max(1, Math.round(abs / 60))
      if (lang === 'sw') return `Baada ya dak ${m}`
      if (lang === 'fr') return `Dans ${m} min`
      return m === 1 ? 'In 1 min' : `In ${m} mins`
    }
    if (abs < 86400) {
      const h = Math.round(abs / 3600)
      if (lang === 'sw') return `Baada ya saa ${h}`
      if (lang === 'fr') return `Dans ${h} h`
      return h === 1 ? 'In 1 hour' : `In ${h} hours`
    }
    const now = new Date()
    const tomorrow = new Date(now)
    tomorrow.setDate(now.getDate() + 1)
    if (sameCalendarDay(dt, tomorrow)) return `${labels.tomorrow}, ${formatClock(dt)}`
    const days = Math.round(abs / 86400)
    if (days <= 14) {
      if (lang === 'sw') return `Baada ya siku ${days}`
      if (lang === 'fr') return `Dans ${days} j`
      return days === 1 ? 'In 1 day' : `In ${days} days`
    }
    return formatHumanDate(dt)
  }

  if (diffSec < 45) return labels.justNow
  if (diffSec < 3600) {
    const m = Math.round(diffSec / 60)
    if (lang === 'sw') return `Dak ${m} zilizopita`
    if (lang === 'fr') return `Il y a ${m} min`
    return m === 1 ? '1 min ago' : `${m} mins ago`
  }
  if (diffSec < 86400) {
    const h = Math.round(diffSec / 3600)
    if (lang === 'sw') return `Saa ${h} zilizopita`
    if (lang === 'fr') return `Il y a ${h} h`
    return h === 1 ? '1 hour ago' : `${h} hours ago`
  }
  const now = new Date()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (sameCalendarDay(dt, yesterday)) return `${labels.yesterday}, ${formatClock(dt)}`
  if (diffSec < 604800) {
    const d = Math.round(diffSec / 86400)
    if (lang === 'sw') return `Siku ${d} zilizopita`
    if (lang === 'fr') return `Il y a ${d} j`
    return d === 1 ? '1 day ago' : `${d} days ago`
  }
  return formatHumanDateTime(dt)
}

export function formatCountdown(seconds?: number | null): string {
  const lang = currentLang()
  const s = Number(seconds ?? 0)
  if (!Number.isFinite(s) || s <= 0) return DAY_LABELS[lang].closed
  if (s < 60) {
    const sec = Math.floor(s)
    return lang === 'sw' ? `Sek ${sec} zimebaki` : lang === 'fr' ? `${sec} s restantes` : `${sec}s left`
  }
  if (s < 3600) {
    const m = Math.floor(s / 60)
    return lang === 'sw' ? `Dak ${m} zimebaki` : lang === 'fr' ? `${m} min restantes` : `${m}m left`
  }
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (lang === 'sw') return m > 0 ? `Saa ${h} dak ${m} zimebaki` : `Saa ${h} zimebaki`
  if (lang === 'fr') return m > 0 ? `${h} h ${m} min restantes` : `${h} h restantes`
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
  const lang = currentLang()
  const code = String(raw ?? '').trim().toLowerCase()
  const map: Record<string, { en: string; sw: string; fr: string }> = {
    selcom: { en: 'Pay with Mobile or Card', sw: 'Lipa kwa Simu au Kadi', fr: 'Payer par Mobile ou Carte' },
    mpesa: { en: 'M-Pesa', sw: 'M-Pesa', fr: 'M-Pesa' },
    tigo_pesa: { en: 'Mixx by Yas', sw: 'Mixx by Yas', fr: 'Mixx by Yas' },
    mixx: { en: 'Mixx by Yas', sw: 'Mixx by Yas', fr: 'Mixx by Yas' },
    airtel_money: { en: 'Airtel Money', sw: 'Airtel Money', fr: 'Airtel Money' },
    mobile_money: { en: 'Mobile Money', sw: 'Pesa ya Simu', fr: 'Mobile Money' },
    cash: { en: 'Cash on delivery', sw: 'Taslimu ikifika', fr: 'Paiement à la livraison' },
    pay_on_delivery: { en: 'Pay on delivery', sw: 'Lipa ikifika', fr: 'Paiement à la livraison' },
    wallet: { en: 'KkooApp Wallet', sw: 'Pochi ya KkooApp', fr: 'Portefeuille KkooApp' },
    card: { en: 'Card', sw: 'Kadi', fr: 'Carte' },
  }
  if (!code) return '—'
  const hit = map[code]
  if (hit) return hit[lang]
  return code.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
