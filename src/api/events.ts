import client from './client'

export type EventTicketClassRow = {
  id: number
  name: string
  description?: string
  price: number
  currency?: string
  capacity: number
  sold_count?: number
  remaining?: number
  is_group_package?: boolean
  group_size?: number
  allow_bill_split?: boolean
  package_includes?: string
  per_person_price?: number
}

export type PlatformEventRow = {
  id: number
  uuid?: string
  title: string
  slug: string
  summary?: string
  description?: string
  category?: string
  venue_name?: string
  city?: string
  cover_image?: string
  starts_at: string
  ends_at?: string
  status?: string
  organizer_name?: string
  is_featured?: boolean
  has_group_packages?: boolean
  group_package_count?: number
  min_group_price?: number
  ticket_class_count?: number
  ticket_classes?: EventTicketClassRow[]
}

export type AdminEventSplitShare = {
  id: number
  name: string
  phone?: string
  amount: number
  status: string
  is_host?: boolean
  paid_at?: string | null
}

export type AdminEventSplitRow = {
  id: number
  share_code: string
  split_mode: string
  status: string
  total_amount: number
  amount_paid: number
  remaining_amount: number
  currency: string
  paid_count: number
  total_shares: number
  host_name?: string
  host_phone?: string
  expires_at?: string
  created_at: string
  event?: { id: number; title: string; slug: string; starts_at: string; venue_name?: string }
  ticket_class?: { id: number; name: string; is_group_package?: boolean; group_size?: number }
  shares?: AdminEventSplitShare[]
}

export const discoverEventsAdminApi = {
  list(params?: { status?: string }) {
    return client.get<{ results: PlatformEventRow[] }>('/discover/admin/events/', { params })
  },
  listSplits(params?: { status?: string }) {
    return client.get<{ results: AdminEventSplitRow[] }>('/discover/admin/splits/', { params })
  },
  create(data: Record<string, unknown>) {
    return client.post<PlatformEventRow>('/discover/admin/events/', data)
  },
  /** Create with cover upload (multipart). Field: cover_image or cover. */
  createWithCover(formData: FormData) {
    return client.post<PlatformEventRow>('/discover/admin/events/', formData)
  },
  update(ref: string, data: Record<string, unknown>) {
    return client.patch<PlatformEventRow>(`/discover/admin/events/${encodeURIComponent(ref)}/`, data)
  },
  /** Update with optional new cover (multipart). */
  updateWithCover(ref: string, formData: FormData) {
    return client.patch<PlatformEventRow>(`/discover/admin/events/${encodeURIComponent(ref)}/`, formData)
  },
  createTicketClass(ref: string, data: Record<string, unknown>) {
    return client.post(`/discover/admin/events/${encodeURIComponent(ref)}/ticket-classes/`, data)
  },
  checkIn(ticket_code: string) {
    return client.post<{ message?: string; attendance_points_awarded?: number }>('/discover/admin/tickets/check-in/', {
      ticket_code,
    })
  },
}

export const discoverEventsPublicApi = {
  list(params?: { city?: string; category?: string; featured?: boolean; group_packages?: boolean }) {
    return client.get<{ results: PlatformEventRow[] }>('/discover/events/', {
      params: {
        ...(params?.city ? { city: params.city } : {}),
        ...(params?.category ? { category: params.category } : {}),
        ...(params?.featured ? { featured: '1' } : {}),
        ...(params?.group_packages ? { group_packages: '1' } : {}),
      },
    })
  },
}
