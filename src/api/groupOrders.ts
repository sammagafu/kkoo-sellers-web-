import client from './client'

export interface AdminGroupOrder {
  id: number
  created_at: string
  updated_at?: string
  creator_user_id: number
  creator_name?: string
  creator_phone?: string
  created_by_staff?: boolean
  seller_user_id: number
  store_name?: string
  is_kkooapp_store?: boolean
  share_code: string
  cutoff_at: string
  seconds_remaining: number
  status: 'open' | 'locked' | 'placed' | 'cancelled' | string
  order_id?: number | null
  notes?: string
  members_count: number
  items_count: number
  estimated_total: number
}

export interface GroupOrderDetailResponse {
  group_order: AdminGroupOrder
  store_name?: string
  members: Array<{ id: number; user_id?: number; guest_name?: string; is_creator?: boolean }>
  items: Array<{ id: number; product_id: number; quantity: number; unit_price: number; member_user_id?: number; notes?: string }>
  seconds_remaining: number
}

export const groupOrdersAdminApi = {
  list(params?: { status?: string; search?: string }) {
    return client.get<{ results: AdminGroupOrder[] }>('/group-orders/admin/', { params })
  },
  detail(code: string) {
    return client.get<GroupOrderDetailResponse>(`/group-orders/${encodeURIComponent(code)}/`)
  },
  create(data: { seller_user_id?: number; cutoff_hours?: number; notes?: string }) {
    return client.post<AdminGroupOrder>('/group-orders/admin/', data)
  },
  lock(code: string) {
    return client.post<AdminGroupOrder>(`/group-orders/admin/${encodeURIComponent(code)}/lock/`)
  },
  cancel(code: string) {
    return client.post<AdminGroupOrder>(`/group-orders/admin/${encodeURIComponent(code)}/cancel/`)
  },
}
