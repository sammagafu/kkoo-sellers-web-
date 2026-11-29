import client from './client'

export type OfferBroadcastRow = {
  id: number
  offer_text: string
  valid_until: string
  offer_code: string
  language: string
  template?: string
  image_url?: string
  status: string
  targeted: number
  delivered: number
  failed: number
  skipped: number
  skipped_no_opt_in: number
  truncated?: boolean
  shop_now_path?: string
  created_at?: string
}

export type OfferBroadcastPayload = {
  offer_text: string
  valid_until: string
  offer_code: string
  language?: string
  image_url?: string
  use_image?: boolean
  user_ids?: number[]
  dry_run?: boolean
  wait?: boolean
}

export const whatsappBroadcastsAdminApi = {
  list() {
    return client.get<{ results: OfferBroadcastRow[]; template?: string }>('/admin/whatsapp/offer-broadcasts/')
  },
  create(data: OfferBroadcastPayload) {
    return client.post<OfferBroadcastRow | Record<string, unknown>>('/admin/whatsapp/offer-broadcasts/', data)
  },
  get(id: number) {
    return client.get(`/admin/whatsapp/offer-broadcasts/${id}/`)
  },
}
