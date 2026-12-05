/**
 * Platform in-app campaigns (buyers app + buyer web) — Fiber §32
 * @see kkooapp-backend-fiber/docs/API.md
 */
import client from './client'

export type CampaignPlacement = 'inapp_advert' | 'promo_banner' | 'promo_carousel' | 'home_hero' | 'rewards_top' | string
export type CampaignChannel = 'web_advert' | 'app_advert' | 'web_banner' | 'app_banner' | 'push' | string

export type CampaignActionType = '' | 'preorder' | string

export interface CampaignScheduleRules {
  /** 0 = Sunday .. 6 = Saturday */
  recurrence_days: number[]
  start_hour: number | null
  end_hour: number | null
  timezone: string
}

export interface CampaignTargetingRules {
  ml_segments?: string[]
  exclude_ml_segments?: string[]
  vertical_has?: string[]
  vertical_missing?: string[]
  min_level?: number | null
  max_level?: number | null
  min_orders?: number | null
  max_orders?: number | null
  zones?: string[]
  cities?: string[]
  days_inactive_min?: number | null
  days_inactive_max?: number | null
}

export interface CampaignTargetingPreviewResult {
  matched_users: number
  sample_user_ids: number[]
}

export type AppCampaignPayload = {
  id?: number
  title: string
  subtitle?: string
  image_url?: string
  placement?: CampaignPlacement | string
  delivery_channels?: string
  gift_voucher_id?: number | null
  gift_label?: string
  flash_sale_id?: number | null
  promotion_id?: number | null
  /** Buyer action: empty = open CTA route; `preorder` links a capped SKU product. */
  action_type?: CampaignActionType
  product_id?: number | null
  /** Promo chip: preorder | limited | flash | new | trending | gift | sale | hot | exclusive | clearance */
  badge?: string
  /** Resolved display text from API (e.g. "Limited offer"). */
  badge_label?: string
  /** Read-only on list when action_type=preorder (from linked SKU stock). */
  remaining_stock?: number | null
  product_slug?: string
  product_title?: string
  cta_label?: string
  cta_route?: string
  cta_external_url?: string
  priority?: number
  start_at: string
  end_at: string
  target_app_key?: string
  max_impressions_per_user?: number
  cooldown_hours?: number
  schedule_rules?: CampaignScheduleRules | null
  targeting_rules?: CampaignTargetingRules | null
  is_active?: boolean
  created_at?: string
  updated_at?: string
}

export type CampaignPushPayload = {
  dry_run?: boolean
  targets?: {
    mode?: 'subscribers' | 'users'
    user_ids?: number[]
    seller_user_ids?: number[]
    include_buyers?: boolean
    include_sellers?: boolean
    include_riders?: boolean
    require_push?: boolean
    /** Device filter: android | ios (iphone maps to ios on the API). */
    platforms?: Array<'android' | 'ios' | string>
  }
}

export const campaignsAdminApi = {
  list() {
    return client.get<{ results: unknown[] }>('/admin/campaigns/')
  },
  create(data: AppCampaignPayload) {
    return client.post('/admin/campaigns/', data)
  },
  /** Create campaign with image upload (multipart). Optional image field: image, image_file, cover_image, or cover. */
  createWithImage(formData: FormData) {
    return client.post('/admin/campaigns/', formData)
  },
  patch(id: number, data: Partial<AppCampaignPayload>) {
    return client.patch(`/admin/campaigns/${id}/`, data)
  },
  /** Update campaign with optional image upload (multipart). */
  patchWithImage(id: number, formData: FormData) {
    return client.patch(`/admin/campaigns/${id}/`, formData)
  },
  delete(id: number) {
    return client.delete(`/admin/campaigns/${id}/`)
  },
  push(id: number, data?: CampaignPushPayload) {
    return client.post(`/admin/campaigns/${id}/push/`, data ?? {})
  },
  previewTargeting(targeting_rules: CampaignTargetingRules) {
    return client.post<CampaignTargetingPreviewResult>('/admin/campaigns/targeting/preview/', {
      targeting_rules,
    })
  },
}

export async function adminPreviewCampaignTargeting(
  targeting_rules: CampaignTargetingRules
): Promise<CampaignTargetingPreviewResult> {
  return client
    .post<CampaignTargetingPreviewResult>('/admin/campaigns/targeting/preview/', {
      targeting_rules,
    })
    .then((r) => r.data)
}
