import client from './client'

export type FleetRole = 'organic' | 'ev_bike_express' | 'ev_tricycle_batch'
export type EnergyType = 'fuel' | 'gas' | 'ev'

export interface LogisticsSettingsPayload {
  id?: number
  delivery_commission_percent?: number
  payout_every_n_rides?: number
  free_rides_before_payout?: number
  min_payout_amount?: number
  passenger_per_km_fuel?: number
  passenger_per_km_gas?: number
  passenger_per_km_ev?: number
  passenger_vehicle_mult_boda?: number
  passenger_vehicle_mult_bajaj?: number
  passenger_vehicle_mult_car?: number
  buy_for_me_free_radius_meters?: number
  buy_for_me_per_km_surcharge_tzs?: number
  online_ride_discount_percent?: number
  online_ride_discount_max_tzs?: number
  non_express_wave_hours?: string
  non_express_max_stops_per_route?: number
  non_express_cluster_radius_km?: number
  non_express_auto_dispatch?: boolean
  updated_at?: string
  updated_by?: { id?: number; first_name?: string; last_name?: string }
}

export interface DriverUpdatePayload {
  quota_daily_deliveries?: number
  quota_weekly_deliveries?: number
  max_active_assignments?: number
  status?: string
  preferred_zones?: string
  full_name?: string
  phone_number?: string
  vehicle_type?: string
  energy_type?: EnergyType | string
  vehicle_number?: string
  license_number?: string
  license_expiry?: string
  nida_number?: string
  company_name?: string
  tin_number?: string
  country_code?: string
  is_company_fleet?: boolean
  fleet_role?: FleetRole | string
  [key: string]: unknown
}

export interface MlRouteStop {
  seq: number
  type: 'pickup' | 'dropoff' | string
  order_id: number
  order_number?: string
  address: string
  lat: number
  lng: number
  leg_km: number
  cum_eta_minutes: number
}

export interface MlPlannedCluster {
  cluster_index: number
  cluster_name: string
  wave_label: string
  order_ids: number[]
  stops: MlRouteStop[]
  total_distance_km: number
  estimated_total_minutes: number
  route_polyline?: string
  route_score: number
  recommended_rider_id?: number | null
  recommended_rider_name?: string
}

export interface MlPlanRoutesRequest {
  wave_label?: string
  cluster_radius_km?: number
  max_stops_per_route?: number
}

export interface MlPlanRoutesResponse {
  wave_label?: string
  clusters_count?: number
  cluster_count?: number
  total_orders?: number
  pending_order_count?: number
  clusters: MlPlannedCluster[]
}

export interface MlDispatchRoutesRequest {
  wave_label?: string
  cluster_radius_km?: number
  max_stops_per_route?: number
  rider_overrides?: Record<string, number>
}

export interface MlDispatchedRoute {
  id: number
  created_at?: string
  rider_id?: number
  rider_name?: string
  status?: string
  notes?: string
  batch_wave_label?: string
  cluster_name?: string
  vehicle_class?: string
  total_distance_km?: number
  planned_stop_count?: number
  estimated_total_minutes?: number
  route_score?: number
  route_polyline?: string
  optimized_stop_order?: unknown
  order_ids?: number[]
  orders_count?: number
}

export interface MlDispatchRoutesResponse {
  routes_created?: number
  dispatched_count?: number
  routes: MlDispatchedRoute[]
}

export interface MlListRoutesResponse {
  count?: number
  results?: MlDispatchedRoute[]
  routes?: MlDispatchedRoute[]
}

export interface DispatchRulesPayload {
  dispatch_directed_offers_enabled?: boolean
  dispatch_bundle_enabled?: boolean
  default_search_radius_meters?: number
  max_search_radius_meters?: number
  offer_timeout_seconds?: number
  max_reassignments?: number
  bundle_pickup_radius_meters?: number
  bundle_dropoff_radius_meters?: number
  bundle_max_added_eta_minutes?: number
  updated_at?: string
}

/** POST /api/v1/admin/logistics/ml-routes/plan/ — dry-run ML clustering + TSP preview for non-express orders. */
export function adminPlanMlRoutes(data?: MlPlanRoutesRequest) {
  return client.post<MlPlanRoutesResponse>('/admin/logistics/ml-routes/plan/', data ?? {})
}

/** POST /api/v1/admin/logistics/ml-routes/dispatch/ — commit ML wave routes & assign electric tricycles. */
export function adminDispatchMlRoutes(data?: MlDispatchRoutesRequest) {
  return client.post<MlDispatchRoutesResponse>('/admin/logistics/ml-routes/dispatch/', data ?? {})
}

/** GET /api/v1/admin/logistics/ml-routes/ — list recent dispatched ML wave routes. */
export function adminListMlRoutes(params?: { limit?: number; wave_label?: string; status?: string }) {
  return client.get<MlListRoutesResponse>('/admin/logistics/ml-routes/', { params })
}

/** Public. API.md: areas, places search, delivery-quote (surge pricing). */
export const logisticsPublicApi = {
  listAreas() {
    return client.get('/logistics/areas/')
  },
  /** Surge pricing: returns base_fee, surge_multiplier (1.0–2.5), total_fee. Use total_fee as delivery_fee when creating order/job. */
  deliveryQuote(params: { delivery_area_id?: number; base_fee?: number }) {
    return client.get<{ base_fee?: number; surge_multiplier?: number; total_fee?: number; demand?: number; available_riders?: number }>('/logistics/delivery-quote/', { params })
  },
  searchPlaces(q: string) {
    return client.get<Array<{ formatted: string; latitude?: number; longitude?: number; place_id?: string; address?: string }>>(
      '/logistics/places/search/',
      { params: { q } }
    )
  },
}

/** Buyer (auth). API.md: order tracking, review assignment. */
export const logisticsBuyerApi = {
  getTracking(orderRef: string | number) {
    return client.get<{ status?: string; rider?: unknown; gps_track_link?: string; delivery_address?: unknown }>(
      `/logistics/orders/${orderRef}/tracking/`
    )
  },
  reviewAssignment(assignmentId: number, data: { rating: number; comment?: string }) {
    return client.post(`/logistics/assignments/${assignmentId}/review/`, data)
  },
}

/** Admin-only. API.md: use these for admin UI to avoid 403 admin_use_admin_endpoints (rider endpoints are for rider app). */
export const logisticsAdminApi = {
  /** GET /logistics/settings/ — commission %, pay-after-N, free rides, min payout, ride discount & non-express ML wave config. */
  getSettings() {
    return client.get<LogisticsSettingsPayload>('/logistics/settings/')
  },
  /** PUT /logistics/settings/ — update commission, pay-after-N, free rides, min payout, ride discount & non-express ML wave config. */
  updateSettings(data: LogisticsSettingsPayload) {
    return client.put<LogisticsSettingsPayload>('/logistics/settings/', data)
  },
  /** GET /logistics/zones/ — list delivery zones (admin). Use this instead of public /logistics/areas/ on admin pages. */
  listZones(params?: Record<string, unknown>) {
    return client.get('/logistics/zones/', { params })
  },
  /**
   * Drivers (a.k.a. riders) — admin management.
   * Note: backend paths remain `/logistics/riders/*`.
   */
  listDrivers(params?: { status?: string; zone?: string }) {
    return client.get('/logistics/riders/', { params })
  },
  getDriver(id: number) {
    return client.get(`/logistics/riders/${id}/`)
  },
  /** PATCH /logistics/riders/:id/ — quotas, status, owned EV fleet role/energy, and onboarding fields. */
  updateDriver(id: number, data: DriverUpdatePayload) {
    return client.patch(`/logistics/riders/${id}/`, data)
  },
  planMlRoutes(data?: MlPlanRoutesRequest) {
    return adminPlanMlRoutes(data)
  },
  dispatchMlRoutes(data?: MlDispatchRoutesRequest) {
    return adminDispatchMlRoutes(data)
  },
  listMlRoutes(params?: { limit?: number; wave_label?: string; status?: string }) {
    return adminListMlRoutes(params)
  },
  /** POST /logistics/riders/:id/verify/ — action "approve" | "reject" */
  verifyDriver(id: number, payload: { action: 'approve' | 'reject'; rejection_reason?: string }) {
    return client.post(`/logistics/riders/${id}/verify/`, payload)
  },
  listDriverDocuments(driverId: number) {
    return client.get<{ results?: unknown[] }>(`/logistics/riders/${driverId}/documents/`)
  },
  listDriverPayouts(driverId: number) {
    return client.get<{ results?: unknown[] }>(`/logistics/riders/${driverId}/payouts/`)
  },
  listPendingOrders(params?: { area?: string; area_id?: number; group_by?: string }) {
    return client.get('/logistics/orders/pending-assignment/', { params })
  },
  /** POST /logistics/assignments/ — manually assign a driver to an order. */
  createAssignment(data: { order_id: number; rider_id: number; route_id?: number }) {
    return client.post('/logistics/assignments/', data)
  },
  getZone(id: number) {
    return client.get(`/logistics/zones/${id}/`)
  },
  getDispatchRules() {
    return client.get<DispatchRulesPayload>('/logistics/dispatch-rules/')
  },
  updateDispatchRules(data: DispatchRulesPayload) {
    return client.put<DispatchRulesPayload>('/logistics/dispatch-rules/', data)
  },
  getZonePricing(id: number) {
    return client.get(`/logistics/zones/${id}/pricing/`)
  },
  setZonePricing(id: number, data: { base_fee?: number; per_km_fee?: number; min_fee?: number; max_fee?: number; currency?: string }) {
    return client.put(`/logistics/zones/${id}/pricing/`, data)
  },
  updateZone(id: number, data: Record<string, unknown>) {
    return client.patch(`/logistics/zones/${id}/`, data)
  },
  createZone(data: {
    name: string
    code: string
    country_code: string
    center_lat: number
    center_lng: number
    radius_km?: number
    base_fee?: number
    per_km_fee?: number
    currency?: string
    is_active?: boolean
  }) {
    return client.post('/logistics/zones/', data)
  },
  listMapPlaces(params?: { status?: string; q?: string; limit?: number }) {
    return client.get<{ results?: unknown[]; count?: number }>('/logistics/map-places/', { params })
  },
  updateMapPlace(id: number, data: Record<string, unknown>) {
    return client.patch(`/logistics/map-places/${id}/`, data)
  },
}

export const logisticsAreasApi = {
  list() {
    return client.get('/logistics/areas/')
  },
}
