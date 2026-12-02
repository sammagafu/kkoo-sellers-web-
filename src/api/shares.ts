/**
 * Sharing (auth except land). Create share, land by ref, earnings, payout, my shares.
 */
import client from './client'

export type ShareCreateResponse = {
  id?: number
  code?: string
  product_id?: number
  land_url?: string
  share_url?: string
  card_url?: string
  buy_url?: string
  share_text?: string
  whatsapp_share_url?: string
  facebook_share_url?: string
  whatsapp_ready?: boolean
  delivered?: boolean
  delivered_to?: string
  deliver_error?: string
}

export type ShareMineRow = {
  id?: number
  code?: string
  product_id?: number
  product_slug?: string
  product_title?: string
  product_name?: string
  share_url?: string
  land_url?: string
  card_url?: string
  share_text?: string
  whatsapp_share_url?: string
  facebook_share_url?: string
  created_at?: string
}

export type SharePayoutRow = {
  id?: number
  amount?: number
  phone_number?: string
  status?: string
  reference?: string
  created_at?: string
}

export type ShareEarningsResponse = {
  units_sold?: number
  commission_pending?: number
  commission_paid?: number
  available_to_payout?: number
  sales?: unknown[]
  payouts?: SharePayoutRow[]
}

export const sharesApi = {
  create(body: {
    product_id?: number
    product_slug?: string
    to?: string
    deliver?: boolean
  }) {
    return client.post<ShareCreateResponse>('/shares/', body)
  },
  sendWhatsAppCTA(body: {
    product_id?: number
    product_slug?: string
    to: string
    message?: string
    button_text?: string
    share_code?: string
  }) {
    return client.post<{
      ok?: boolean
      to?: string
      product_id?: number
      button_url?: string
      button_text?: string
      error?: string
    }>('/shares/whatsapp-cta/', body)
  },
  land(ref: string) {
    return client.get<{ share_code?: string; product?: unknown }>('/shares/land/', { params: { ref } })
  },
  listMine() {
    return client.get<{ results?: ShareMineRow[]; count?: number }>('/shares/mine/')
  },
  getEarnings() {
    return client.get<ShareEarningsResponse>('/shares/earnings/')
  },
  requestPayout(body: {
    amount?: number
    phone_number: string
    method?: string
    mno?: string
    payout_method?: string
  }) {
    return client.post<{
      payout?: SharePayoutRow & { method?: string }
      rail?: string
      mno?: string
      method?: string
      simulated?: boolean
      message?: string
      error?: string
    }>('/shares/payout-request/', body)
  },
}
