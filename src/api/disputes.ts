import client from './client'

export interface AdminDisputeUser {
  id: number
  name: string
  phone_number?: string
  email?: string
}

export interface AdminDisputeOrder {
  id: number
  order_number?: string
  status?: string
  payment_status?: string
  payment_method?: string
  total_amount?: number
  delivery_fee?: number
  delivery_location_text?: string
  delivered_at?: string | null
  is_test_order?: boolean
  items_count?: number
  items_summary?: string[]
}

export interface AdminDisputeAssignment {
  id: number
  status?: string
  rider_id?: number | null
  rider_name?: string
  rider_phone?: string
  rider_earning?: number
  delivery_fee_at_complete?: number
  proof_photo_url?: string
  proof_note?: string
  delivered_to_name?: string
  delivered_at?: string | null
  buyer_rating?: number | null
  buyer_review?: string
  rider_rating?: number | null
  rider_review?: string
}

export interface AdminDisputeEvidence {
  id: number
  file_url: string
  description?: string
  created_at?: string
}

export interface AdminDispute {
  id: number
  created_at: string
  updated_at?: string
  subject_type: 'order' | 'rider_payment' | string
  order_id?: number
  assignment_id?: number | null
  payout_id?: number | null
  user_id?: number
  reason: string
  description: string
  status: string
  raw_status?: string
  resolution?: string
  admin_notes?: string
  resolved_at?: string | null
  resolved_by_id?: number | null
  filed_by?: AdminDisputeUser | null
  resolved_by?: AdminDisputeUser | null
  order?: AdminDisputeOrder | null
  assignment?: AdminDisputeAssignment | null
  evidence?: AdminDisputeEvidence[]
}

/** Admin disputes. GET /disputes/admin/, GET /disputes/admin/:id/, POST /disputes/:id/resolve/ */
export const disputesAdminApi = {
  list(params?: { page?: number; page_size?: number; status?: string; subject_type?: 'order' | 'rider_payment' }) {
    return client.get<{ results: AdminDispute[] }>('/disputes/admin/', { params })
  },
  detail(id: number) {
    return client.get<AdminDispute>(`/disputes/admin/${id}/`)
  },
  resolve(id: number, data: { resolution: string; admin_notes?: string }) {
    return client.post<AdminDispute>(`/disputes/${id}/resolve/`, data)
  },
}
