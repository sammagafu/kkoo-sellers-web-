import client from './client'

export type OpsFollowUp = {
  id: number
  kind: 'abandoned_cart' | 'delayed' | 'cancelled' | string
  status: 'open' | 'in_progress' | 'resolved' | string
  source_key?: string
  user_id?: number
  seller_user_id?: number | null
  order_id?: number | null
  order_seller_id?: number | null
  cart_id?: number | null
  title?: string
  summary?: string
  cancel_reason?: string
  note?: string
  buyer_phone?: string
  buyer_name?: string
  assigned_to_user_id?: number | null
  notified_at?: string | null
  notify_status?: string | null
  notify_channel?: string | null
  detected_at?: string
}

export type AbandonedCartNotifyResult = {
  considered?: number
  sent?: number
  skipped?: number
  failed?: number
}

export const followUpsAdminApi = {
  list(params?: { kind?: string; status?: string; q?: string }) {
    return client.get<{ results?: OpsFollowUp[]; count?: number }>('/admin/follow-ups/', { params })
  },
  sync() {
    return client.post<{ created?: number; updated?: number; synced_at?: string }>('/admin/follow-ups/sync/')
  },
  patch(id: number, data: { status?: string; note?: string; assigned_to_user_id?: number | null }) {
    return client.patch(`/admin/follow-ups/${id}/`, data)
  },
  notifyAbandonedCarts(params?: { limit?: number }) {
    return client.post<{ ok?: boolean; result?: AbandonedCartNotifyResult }>(
      '/admin/automations/abandoned-cart/notify/',
      null,
      { params },
    )
  },
}

export const followUpsSellerApi = {
  list(params?: { kind?: string; status?: string; q?: string }) {
    return client.get<{ results?: OpsFollowUp[]; count?: number }>('/seller/follow-ups/', { params })
  },
  sync() {
    return client.post<{ created?: number; updated?: number; synced_at?: string }>('/seller/follow-ups/sync/')
  },
  patch(id: number, data: { status?: string; note?: string }) {
    return client.patch(`/seller/follow-ups/${id}/`, data)
  },
}
