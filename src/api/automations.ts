import client from './client'

export type MarketingRunResult = {
  considered?: number
  queued?: number
  sent_direct?: number
  skipped?: number
  failed?: number
}

export const automationsAdminApi = {
  notifyAbandonedCarts(params?: { limit?: number }) {
    return client.post<{ ok?: boolean; result?: Record<string, number> }>(
      '/admin/automations/abandoned-cart/notify/',
      null,
      { params },
    )
  },
  runMarketing(params?: { limit?: number }) {
    return client.post<{ ok?: boolean; result?: MarketingRunResult }>(
      '/admin/automations/marketing/run/',
      null,
      { params },
    )
  },
}

export const automationsSellerApi = {
  notifyAbandonedCarts(params?: { limit?: number }) {
    return client.post<{ ok?: boolean; result?: Record<string, number> }>(
      '/seller/automations/abandoned-cart/notify/',
      null,
      { params },
    )
  },
}
