import client from './client'

export type MlInsightRun = {
  id: number
  run_uuid?: string
  kind?: string
  scope?: string
  seller_id?: number | null
  status?: string
  stats?: unknown
  error_text?: string
  finished_at?: string | null
  created_at?: string
}

export type MlBuyerSegment = {
  id: number
  run_uuid?: string
  scope?: string
  seller_id?: number | null
  cluster_index?: number
  label?: string
  member_count?: number
  campaign_segment_id?: number | null
  centroid?: unknown
  raw_centroid?: unknown
}

export type MlSegmentMember = {
  id?: number
  segment_id?: number
  user_id?: number
  cluster_index?: number
  distance?: number
  recency_days?: number
  frequency?: number
  monetary?: number
  avg_order_value?: number
}

export type MlGeoHotspot = {
  id: number
  run_uuid?: string
  actor_type?: string
  event_type?: string
  hours_window?: number
  cluster_index?: number
  center_lat?: number
  center_lng?: number
  cell?: string
  member_count?: number
  event_count?: number
}

export type ProductCoPurchaseEdge = {
  id?: number
  product_id?: number
  related_product_id?: number
  pair_count?: number
  confidence?: number
  lift?: number
}

export type MlSyncResult = {
  ok?: boolean
  synced_at?: string
  results?: { kind?: string; status?: string; error?: string; run_uuid?: string }[]
}

export const mlInsightsAdminApi = {
  sync(params?: { kinds?: string }) {
    return client.post<MlSyncResult>('/admin/ml/sync/', null, { params })
  },
  listRuns(params?: { kind?: string }) {
    return client.get<{ runs?: MlInsightRun[]; count?: number }>('/admin/ml/runs/', { params })
  },
  listSegments() {
    return client.get<{ segments?: MlBuyerSegment[]; count?: number }>('/admin/ml/segments/')
  },
  listSegmentMembers(id: number, params?: { limit?: number }) {
    return client.get<{ segment?: MlBuyerSegment; members?: MlSegmentMember[]; count?: number }>(
      `/admin/ml/segments/${id}/members/`,
      { params },
    )
  },
  listHotspots(params?: { actor_type?: string; event_type?: string }) {
    return client.get<{ hotspots?: MlGeoHotspot[]; count?: number }>('/admin/ml/hotspots/', { params })
  },
  listCoPurchase(params?: { product_id?: number; limit?: number }) {
    return client.get<{ edges?: ProductCoPurchaseEdge[]; count?: number; product_id?: number }>(
      '/admin/ml/copurchase/',
      { params },
    )
  },
}

export const mlInsightsSellerApi = {
  sync(params?: { kinds?: string }) {
    return client.post<MlSyncResult>('/seller/ml/sync/', null, { params })
  },
  listSegments() {
    return client.get<{ segments?: MlBuyerSegment[]; count?: number }>('/seller/ml/segments/')
  },
  listSegmentMembers(id: number, params?: { limit?: number }) {
    return client.get<{ segment?: MlBuyerSegment; members?: MlSegmentMember[]; count?: number }>(
      `/seller/ml/segments/${id}/members/`,
      { params },
    )
  },
  listCoPurchase(params?: { product_id?: number; limit?: number }) {
    return client.get<{ edges?: ProductCoPurchaseEdge[]; count?: number; product_id?: number }>(
      '/seller/ml/copurchase/',
      { params },
    )
  },
  listHotspots(params?: { actor_type?: string; event_type?: string }) {
    return client.get<{ hotspots?: MlGeoHotspot[]; count?: number }>('/seller/ml/hotspots/', { params })
  },
}
