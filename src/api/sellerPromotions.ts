import client from './client'

export type SellerPromotion = {
  id: number
  name?: string
  slug?: string
  description?: string
  discount_percent?: number
  min_order_amount?: number
  is_active?: boolean
  start_datetime?: string
  end_datetime?: string
}

export const sellerPromotionsApi = {
  list() {
    return client.get<{ results?: SellerPromotion[]; count?: number }>('/seller/promotions/')
  },
  create(data: {
    name: string
    description?: string
    discount_percent: number
    min_order_amount?: number
    days_active?: number
    is_active?: boolean
    target_app_key?: string
  }) {
    return client.post<SellerPromotion>('/seller/promotions/', data)
  },
}
