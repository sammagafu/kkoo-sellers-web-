<template>
  <VerticalLayout>
    <!-- ML Non-Express Electric Tricycle Wave Planner -->
    <b-card class="mb-4">
      <template #header>
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <h5 class="card-title mb-0">ML Non-Express Electric Tricycle Wave Planner</h5>
            <small class="text-muted">
              Cluster pending non-express orders by Dar neighborhood, optimize Pickup → Drop-off stops, and dispatch to owned EV tricycles.
            </small>
          </div>
          <div class="d-flex flex-wrap align-items-center gap-2">
            <b-button variant="outline-secondary" size="sm" :to="{ name: 'admin.logistics.settings' }">
              Wave &amp; Ride Settings
            </b-button>
            <b-button variant="outline-primary" size="sm" :disabled="mlRoutesLoading" @click="loadMlRoutes">
              Refresh History
            </b-button>
          </div>
        </div>
      </template>

      <!-- Configured Wave Summary Bar -->
      <div class="border rounded p-3 mb-3 bg-light-subtle">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <span class="small fw-semibold text-muted">Daily Waves (EAT):</span>
            <b-button
              v-for="timeSlot in configuredWaveSlots"
              :key="timeSlot"
              size="sm"
              :variant="selectedWaveSlot === timeSlot ? 'primary' : 'outline-primary'"
              @click="selectWaveSlot(timeSlot)"
            >
              {{ timeSlot }} EAT
            </b-button>
            <b-badge variant="light" class="text-dark border">
              Radius: {{ waveSettings.non_express_cluster_radius_km }} km
            </b-badge>
            <b-badge variant="light" class="text-dark border">
              Max Stops: {{ waveSettings.non_express_max_stops_per_route }}
            </b-badge>
          </div>
          <div class="d-flex align-items-center gap-2">
            <b-form-checkbox
              id="planner-auto-dispatch"
              :model-value="waveSettings.non_express_auto_dispatch"
              switch
              :disabled="autoDispatchSaving"
              @update:model-value="toggleAutoDispatch"
            >
              <span class="small fw-semibold">Auto-Dispatch Waves</span>
            </b-form-checkbox>
          </div>
        </div>
      </div>

      <!-- Run Controls -->
      <b-row class="g-2 align-items-end mb-3">
        <b-col md="4">
          <b-form-group label="Wave label (optional)" label-for="ml-wave-label" class="mb-0">
            <b-form-input
              id="ml-wave-label"
              v-model="planForm.wave_label"
              size="sm"
              placeholder="Auto (e.g. 2026-12-06 10:00)"
            />
          </b-form-group>
        </b-col>
        <b-col md="2">
          <b-form-group label="Cluster radius (km)" label-for="ml-cluster-radius" class="mb-0">
            <b-form-input
              id="ml-cluster-radius"
              v-model.number="planForm.cluster_radius_km"
              type="number"
              size="sm"
              min="0.5"
              max="25"
              step="0.5"
            />
          </b-form-group>
        </b-col>
        <b-col md="2">
          <b-form-group label="Max stops / route" label-for="ml-max-stops" class="mb-0">
            <b-form-input
              id="ml-max-stops"
              v-model.number="planForm.max_stops_per_route"
              type="number"
              size="sm"
              min="2"
              max="50"
              step="1"
            />
          </b-form-group>
        </b-col>
        <b-col md="4" class="d-flex flex-wrap gap-2 justify-content-md-end">
          <b-button
            variant="primary"
            size="sm"
            :disabled="planning || dispatching"
            @click="previewMlRoutes"
          >
            {{ planning ? 'Planning…' : 'Preview ML Routes' }}
          </b-button>
          <b-button
            variant="success"
            size="sm"
            :disabled="dispatching || planning"
            @click="dispatchMlWave"
          >
            {{
              dispatching
                ? 'Dispatching…'
                : plannedClusters.length
                  ? `Dispatch Wave to Electric Tricycles (${plannedClusters.length})`
                  : 'Dispatch Wave to Electric Tricycles'
            }}
          </b-button>
        </b-col>
      </b-row>

      <b-alert v-if="plannerError" variant="danger" show class="mb-3">{{ plannerError }}</b-alert>
      <b-alert v-if="dispatchMessage" variant="success" show class="mb-3">{{ dispatchMessage }}</b-alert>

      <!-- Dry-Run Preview Results -->
      <div v-if="planResponse" class="mb-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <h6 class="mb-0">Planned Neighborhood Clusters</h6>
            <b-badge v-if="planResponse.wave_label" variant="primary">
              Wave: {{ planResponse.wave_label }}
            </b-badge>
            <b-badge variant="info">
              {{ previewOrderCount }} pending orders
            </b-badge>
            <b-badge variant="success">
              {{ previewClusterCount }} tricycle routes
            </b-badge>
          </div>
          <small class="text-muted">Dry-run preview — override any rider below before dispatching.</small>
        </div>

        <b-alert v-if="!plannedClusters.length" variant="info" show class="mb-0">
          No pending non-express orders are waiting to be batched in this wave.
        </b-alert>

        <div v-else class="d-flex flex-column gap-3">
          <div
            v-for="cluster in plannedClusters"
            :key="cluster.cluster_index"
            class="border rounded p-3"
          >
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <div class="d-flex flex-wrap align-items-center gap-2">
                <b-badge variant="dark">#{{ cluster.cluster_index + 1 }}</b-badge>
                <span class="fw-semibold">{{ cluster.cluster_name || `Cluster ${cluster.cluster_index + 1}` }}</span>
                <b-badge variant="primary">{{ cluster.order_ids?.length ?? 0 }} orders</b-badge>
                <b-badge variant="light" class="text-dark border">{{ cluster.stops?.length ?? 0 }} stops</b-badge>
                <b-badge variant="light" class="text-dark border">
                  {{ formatKm(cluster.total_distance_km) }} km
                </b-badge>
                <b-badge variant="light" class="text-dark border">
                  ~{{ cluster.estimated_total_minutes ?? 0 }} min
                </b-badge>
                <b-badge :variant="scoreVariant(cluster.route_score)">
                  Score {{ Math.round(cluster.route_score ?? 0) }}/100
                </b-badge>
              </div>
              <b-button
                size="sm"
                variant="outline-secondary"
                @click="toggleClusterStops(cluster.cluster_index)"
              >
                {{
                  expandedClusters[cluster.cluster_index]
                    ? 'Hide stops'
                    : `Pickup → Drop-off stops (${cluster.stops?.length ?? 0})`
                }}
              </b-button>
            </div>

            <b-row class="g-2 align-items-center">
              <b-col md="5">
                <div class="small text-muted">
                  Recommended EV Tricycle Driver:
                  <strong class="text-body">
                    {{ cluster.recommended_rider_name || (cluster.recommended_rider_id ? `Driver #${cluster.recommended_rider_id}` : 'Auto-select available') }}
                  </strong>
                </div>
              </b-col>
              <b-col md="7">
                <div class="d-flex align-items-center gap-2">
                  <label :for="`rider-override-${cluster.cluster_index}`" class="small text-muted text-nowrap mb-0">
                    Assign Driver:
                  </label>
                  <b-form-select
                    :id="`rider-override-${cluster.cluster_index}`"
                    v-model="riderOverrides[String(cluster.cluster_index)]"
                    size="sm"
                    :options="riderOverrideOptions(cluster)"
                  />
                </div>
              </b-col>
            </b-row>

            <div v-if="expandedClusters[cluster.cluster_index]" class="mt-3">
              <b-table
                v-if="cluster.stops?.length"
                :items="cluster.stops"
                :fields="stopFields"
                small
                striped
                responsive
                class="mb-0"
              >
                <template #cell(type)="row">
                  <b-badge :variant="String(row.item.type).toLowerCase() === 'pickup' ? 'info' : 'primary'">
                    {{ String(row.item.type).toLowerCase() === 'pickup' ? 'Pickup' : 'Drop-off' }}
                  </b-badge>
                </template>
                <template #cell(order_number)="row">
                  <span class="fw-semibold">{{ row.item.order_number || `#${row.item.order_id}` }}</span>
                </template>
                <template #cell(leg_km)="row">
                  <span>{{ formatKm(row.item.leg_km) }} km</span>
                </template>
                <template #cell(cum_eta_minutes)="row">
                  <span>{{ row.item.cum_eta_minutes }} min</span>
                </template>
              </b-table>
              <p v-else class="small text-muted mb-0">No stops in this cluster.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent Dispatched ML Wave Routes Table -->
      <div>
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <h6 class="mb-0">Recent Dispatched ML Wave Routes</h6>
          <span class="small text-muted">{{ recentMlRoutes.length }} route(s)</span>
        </div>
        <p v-if="mlRoutesError" class="text-danger small mb-2">{{ mlRoutesError }}</p>
        <b-table
          v-if="recentMlRoutes.length"
          :items="recentMlRoutes"
          :fields="mlRouteFields"
          small
          striped
          responsive
          class="mb-0"
        >
          <template #cell(batch_wave_label)="row">
            <b-badge variant="primary">{{ row.item.batch_wave_label || '—' }}</b-badge>
          </template>
          <template #cell(vehicle_class)="row">
            <b-badge variant="success">{{ formatVehicleClass(row.item.vehicle_class) }}</b-badge>
          </template>
          <template #cell(rider_name)="row">
            <span>{{ row.item.rider_name || (row.item.rider_id ? `Driver #${row.item.rider_id}` : '—') }}</span>
          </template>
          <template #cell(planned_stop_count)="row">
            <span>
              {{ row.item.orders_count ?? row.item.order_ids?.length ?? 0 }} orders /
              {{ row.item.planned_stop_count ?? 0 }} stops
            </span>
          </template>
          <template #cell(total_distance_km)="row">
            <span>{{ formatKm(row.item.total_distance_km) }} km</span>
          </template>
          <template #cell(estimated_total_minutes)="row">
            <span>{{ row.item.estimated_total_minutes ?? 0 }} min</span>
          </template>
          <template #cell(route_score)="row">
            <b-badge :variant="scoreVariant(row.item.route_score)">
              {{ Math.round(Number(row.item.route_score ?? 0)) }}
            </b-badge>
          </template>
          <template #cell(status)="row">
            <b-badge :variant="routeStatusVariant(row.item.status)">
              {{ row.item.status || 'planned' }}
            </b-badge>
          </template>
          <template #cell(created_at)="row">
            <span class="small text-muted">{{ formatDateTime(row.item.created_at) }}</span>
          </template>
        </b-table>
        <p v-else-if="mlRoutesLoading" class="text-muted small mb-0">Loading recent ML wave routes…</p>
        <p v-else class="text-muted small mb-0">No ML wave routes dispatched yet.</p>
      </div>
    </b-card>

    <!-- Pending Unassigned Orders Queue (Manual Dispatch) -->
    <div class="mb-4">
      <KkooAdminTable
        title="Pending Dispatch Queue"
        subtitle="Orders ready for delivery that do not yet have a driver assigned. Assign an active driver manually or batch them in the ML wave planner above."
        :items="pendingOrders"
        :columns="pendingOrderColumns"
        :loading="pendingOrdersLoading"
        :error="pendingOrdersError"
        :search-keys="['order_number', 'id', 'delivery_zone', 'delivery_location_text', 'delivery_type']"
        search-placeholder="Search order #, zone, destination…"
        default-sort-key="created_at"
        default-sort-dir="asc"
        :page-size="10"
        export-filename="pending-dispatch-orders.csv"
        empty-title="All orders are dispatched"
        empty-message="No orders are currently waiting for a driver."
        @refresh="loadPendingOrders"
        @clear-error="pendingOrdersError = ''"
      >
        <template #header-badges>
          <b-badge :variant="pendingOrders.length ? 'warning' : 'success'" class="px-2 py-2">
            {{ pendingOrders.length }} waiting for driver
          </b-badge>
        </template>

        <template #cell-order_number="{ item }">
          <div class="fw-bold">
            <router-link :to="{ name: 'admin.orders.detail', params: { id: String(item.id) } }" class="text-decoration-none">
              {{ item.order_number || `Order #${item.id}` }}
            </router-link>
          </div>
          <div class="text-muted small" :title="formatExactDateTime(item.created_at)">
            Waiting {{ formatRelativeTime(item.created_at) }}
          </div>
        </template>

        <template #cell-delivery="{ item }">
          <div class="fw-semibold">{{ item.delivery_zone || 'Unspecified zone' }}</div>
          <div class="text-muted small text-truncate" style="max-width: 240px;">
            {{ item.delivery_location_text || '—' }}
          </div>
        </template>

        <template #cell-delivery_type="{ item }">
          <b-badge :variant="String(item.delivery_type).toLowerCase() === 'express' ? 'danger' : 'info'">
            {{ String(item.delivery_type).toLowerCase() === 'express' ? 'Express' : 'Standard' }}
          </b-badge>
          <div class="small text-muted mt-1">{{ formatTzs(item.delivery_fee ?? item.total_amount) }}</div>
        </template>

        <template #cell-status="{ item }">
          <b-badge :variant="humanizeStatus(item.status).variant">
            {{ humanizeStatus(item.status).label }}
          </b-badge>
        </template>

        <template #cell-actions="{ item }">
          <KkooRowActions
            :primary="{ label: 'Assign driver', variant: 'primary', onClick: () => openAssignModal(item) }"
            :items="[
              {
                label: 'View order details',
                icon: 'solar:eye-linear',
                to: { name: 'admin.orders.detail', params: { id: String(item.id) } },
              },
            ]"
          />
        </template>
      </KkooAdminTable>
    </div>

    <!-- Drivers & Owned EV Fleet Management -->
    <KkooAdminTable
      title="Drivers & Owned EV Fleet"
      subtitle="Verify drivers, review delivery ratings, assign KKOO owned EV fleet roles, and monitor availability."
      :items="filteredDrivers"
      :columns="driverColumns"
      :loading="loading"
      :error="error"
      :status-tabs="driverStatusTabs"
      v-model:status-value="status"
      :search-keys="['full_name', 'phone_number', 'vehicle_type', 'vehicle_number', 'fleet_role', 'verification_status']"
      search-placeholder="Search driver name, phone, plate…"
      default-sort-key="rating"
      default-sort-dir="desc"
      export-filename="drivers-fleet.csv"
      empty-title="No drivers match this filter"
      empty-message="Try switching status tabs or clearing your search."
      @refresh="load"
      @clear-error="error = ''"
    >
      <template #header-badges>
        <b-badge variant="info" class="py-2">EV Bike Express: {{ evBikeCount }}</b-badge>
        <b-badge variant="success" class="py-2">EV Tricycle Batch: {{ evTricycleCount }}</b-badge>
        <b-badge variant="dark" class="py-2">Company Fleet: {{ companyFleetCount }}</b-badge>
      </template>

      <template #filters>
        <b-form-select v-model="zone" :options="zoneOptions" size="sm" class="w-auto" @change="load" />
        <b-form-select v-model="fleetRoleFilter" :options="fleetRoleFilterOptions" size="sm" class="w-auto" />
      </template>

      <template #cell-user="{ item }">
        <div class="fw-semibold">
          <router-link :to="{ name: 'admin.drivers.detail', params: { id: String(item.id) } }" class="text-decoration-none">
            {{ displayName(item as DriverRow) }}
          </router-link>
        </div>
        <div class="text-muted small">
          {{ displayPhone(item as DriverRow) }}
          <span v-if="item.vehicle_type"> · {{ humanizeStatus(item.vehicle_type).label }}</span>
          <span v-if="item.vehicle_number"> ({{ item.vehicle_number }})</span>
        </div>
      </template>

      <template #cell-rating="{ item }">
        <div class="fw-semibold">
          <span class="text-warning">★</span> {{ formatDriverRating(item.rating) }}
        </div>
        <div class="text-muted small">{{ item.total_deliveries ?? 0 }} deliveries</div>
      </template>

      <template #cell-fleet_role="{ item }">
        <div class="d-flex flex-wrap align-items-center gap-1">
          <b-badge :variant="fleetRoleVariant(item.fleet_role as string)">
            {{ fleetRoleLabel(item.fleet_role as string) }}
          </b-badge>
          <b-badge v-if="item.is_company_fleet" variant="dark">Company</b-badge>
          <b-badge :variant="energyVariant(item.energy_type as string)">
            {{ energyLabel(item.energy_type as string) }}
          </b-badge>
        </div>
      </template>

      <template #cell-status="{ item }">
        <b-badge :variant="humanizeStatus(item.status).variant">
          {{ humanizeStatus(item.status).label }}
        </b-badge>
      </template>

      <template #cell-verification_status="{ item }">
        <b-badge :variant="humanizeStatus(item.verification_status).variant">
          {{ humanizeStatus(item.verification_status).label }}
        </b-badge>
      </template>

      <template #cell-actions="{ item }">
        <KkooRowActions
          :primary="{
            label: 'View',
            variant: 'outline-primary',
            to: { name: 'admin.drivers.detail', params: { id: String(item.id) } },
          }"
          :items="[
            {
              label: 'Edit EV fleet role',
              icon: 'solar:bolt-linear',
              onClick: () => openFleetModal(item as DriverRow),
            },
            { divider: true, hidden: String(item.verification_status).toLowerCase() === 'verified' },
            {
              label: 'Approve driver',
              icon: 'solar:check-circle-linear',
              hidden: String(item.verification_status).toLowerCase() === 'verified',
              onClick: () => quickVerifyDriver(item as DriverRow, 'approve'),
            },
            {
              label: 'Reject driver',
              icon: 'solar:close-circle-linear',
              danger: true,
              hidden: String(item.verification_status).toLowerCase() === 'rejected',
              onClick: () => quickVerifyDriver(item as DriverRow, 'reject'),
            },
          ]"
        />
      </template>
    </KkooAdminTable>

    <!-- Manual Assign Driver Modal -->
    <b-modal
      v-model="showAssignModal"
      :title="`Assign Driver — ${assigningOrder?.order_number || '#' + (assigningOrder?.id ?? '')}`"
      hide-footer
    >
      <b-alert v-if="assignError" variant="danger" show class="small py-2">{{ assignError }}</b-alert>
      <p v-if="assigningOrder" class="small text-muted mb-3">
        Destination: <strong>{{ assigningOrder.delivery_location_text || assigningOrder.delivery_zone || '—' }}</strong>
      </p>
      <b-form-group label="Select verified driver" class="mb-3">
        <b-form-select v-model="selectedAssignRiderId" :options="assignableDriverOptions" />
      </b-form-group>
      <div class="d-flex justify-content-end gap-2">
        <b-button variant="outline-secondary" :disabled="assignSaving" @click="showAssignModal = false">Cancel</b-button>
        <b-button variant="primary" :disabled="assignSaving || !selectedAssignRiderId" @click="submitManualAssign">
          {{ assignSaving ? 'Assigning…' : 'Confirm assignment' }}
        </b-button>
      </div>
    </b-modal>

    <!-- Quick Edit Owned EV Fleet Role Modal -->
    <b-modal
      v-model="showFleetModal"
      :title="`Owned EV Fleet Role — ${editingDriver ? displayName(editingDriver) : ''}`"
      :ok-disabled="fleetModalSaving"
      ok-title="Save fleet role"
      @ok="saveDriverFleetRole"
      @hidden="resetFleetModal"
    >
      <b-form-group label="Fleet Role" label-for="modal-fleet-role">
        <b-form-select
          id="modal-fleet-role"
          v-model="fleetEditForm.fleet_role"
          :options="fleetRoleOptions"
          @update:model-value="onModalFleetRoleChange"
        />
      </b-form-group>
      <b-form-group label="Energy Type" label-for="modal-energy-type">
        <b-form-select
          id="modal-energy-type"
          v-model="fleetEditForm.energy_type"
          :options="energyTypeOptions"
        />
      </b-form-group>
      <b-form-group label="Company Fleet Ownership" label-for="modal-company-fleet">
        <b-form-checkbox id="modal-company-fleet" v-model="fleetEditForm.is_company_fleet" switch>
          Owned by KKOO EV Fleet
        </b-form-checkbox>
      </b-form-group>
      <b-alert v-if="fleetModalError" variant="danger" show class="mb-0">{{ fleetModalError }}</b-alert>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import KkooAdminTable, { type AdminTableColumn, type StatusTab } from '@/components/admin/KkooAdminTable.vue'
import KkooRowActions from '@/components/admin/KkooRowActions.vue'
import { formatExactDateTime, formatRelativeTime, formatTzs, humanizeStatus } from '@/utils/humanFormat'
import { computed, onMounted, reactive, ref } from 'vue'
import {
  adminDispatchMlRoutes,
  adminListMlRoutes,
  adminPlanMlRoutes,
  logisticsAdminApi,
  type EnergyType,
  type FleetRole,
  type MlDispatchedRoute,
  type MlPlanRoutesResponse,
  type MlPlannedCluster,
} from '@/api'
import { formatApiError } from '@/utils/formatApiError'
import { toastError, toastSuccess } from '@/utils/toast'

type DriverRow = Record<string, unknown> & {
  id?: number
  status?: string
  verification_status?: string
  fleet_role?: FleetRole | string
  energy_type?: EnergyType | string
  is_company_fleet?: boolean
  vehicle_type?: string
  user?: Record<string, unknown>
}

const loading = ref(false)
const error = ref('')
const drivers = ref<DriverRow[]>([])
const status = ref<string>('')
const zone = ref<string>('all')
const fleetRoleFilter = ref<string>('all')
const zones = ref<Array<{ id?: number; name?: string; code?: string }>>([])

// Pending Unassigned Orders queue & manual dispatch state
const pendingOrders = ref<Record<string, unknown>[]>([])
const pendingOrdersLoading = ref(false)
const pendingOrdersError = ref('')
const showAssignModal = ref(false)
const assigningOrder = ref<Record<string, unknown> | null>(null)
const selectedAssignRiderId = ref<number>(0)
const assignSaving = ref(false)
const assignError = ref('')

const pendingOrderColumns: AdminTableColumn[] = [
  { key: 'order_number', label: 'Order', sortable: true, sortValue: (r) => String(r.created_at ?? '') },
  { key: 'delivery', label: 'Zone & destination', sortable: true, sortValue: (r) => String(r.delivery_zone ?? '') },
  { key: 'delivery_type', label: 'Speed & fee', sortable: true, sortValue: (r) => Number(r.delivery_fee ?? r.total_amount ?? 0) },
  { key: 'status', label: 'Status', sortable: true },
  { key: 'actions', label: 'Actions', align: 'right' },
]

const driverColumns: AdminTableColumn[] = [
  { key: 'user', label: 'Driver & vehicle', sortable: true, sortValue: (r) => displayName(r as DriverRow), exportValue: (r) => `${displayName(r as DriverRow)} (${displayPhone(r as DriverRow)})` },
  { key: 'rating', label: 'Rating & trips', sortable: true, sortValue: (r) => Number(r.rating ?? 0) },
  { key: 'fleet_role', label: 'EV Fleet & Energy', sortable: true },
  { key: 'status', label: 'Status', sortable: true, exportValue: (r) => humanizeStatus(r.status).label },
  { key: 'verification_status', label: 'Verification', sortable: true, exportValue: (r) => humanizeStatus(r.verification_status).label },
  { key: 'actions', label: 'Actions', align: 'right' },
]

const driverStatusTabs = computed<StatusTab[]>(() => {
  const counts: Record<string, number> = {}
  for (const d of drivers.value) {
    const s = String(d.status ?? '').toLowerCase()
    counts[s] = (counts[s] ?? 0) + 1
  }
  return [
    { value: '', label: 'All', count: drivers.value.length },
    { value: 'active', label: 'Active', count: counts.active ?? 0 },
    { value: 'pending', label: 'Pending', count: counts.pending ?? 0 },
    { value: 'inactive', label: 'Inactive', count: counts.inactive ?? 0 },
    { value: 'rejected', label: 'Rejected', count: counts.rejected ?? 0 },
  ]
})

const assignableDriverOptions = computed(() => {
  const opts: Array<{ value: number; text: string }> = [{ value: 0, text: 'Choose a driver…' }]
  for (const d of sortedRidersForOverride.value) {
    const id = Number(d.id)
    if (!id) continue
    opts.push({
      value: id,
      text: `${displayName(d)} · ★${formatDriverRating(d.rating)} · ${fleetRoleLabel(d.fleet_role)} (${humanizeStatus(d.status).label})`,
    })
  }
  return opts
})

function formatDriverRating(raw: unknown): string {
  const n = Number(raw)
  if (!Number.isFinite(n) || n <= 0) return '5.0'
  return n.toFixed(1)
}

function openAssignModal(order: Record<string, unknown>) {
  assigningOrder.value = order
  selectedAssignRiderId.value = 0
  assignError.value = ''
  showAssignModal.value = true
}

async function submitManualAssign() {
  const orderId = Number(assigningOrder.value?.id ?? 0)
  const riderId = Number(selectedAssignRiderId.value)
  if (!orderId || !riderId) return
  assignSaving.value = true
  assignError.value = ''
  try {
    await logisticsAdminApi.createAssignment({ order_id: orderId, rider_id: riderId })
    showAssignModal.value = false
    toastSuccess(`Assigned driver to ${assigningOrder.value?.order_number || `Order #${orderId}`}`)
    await loadPendingOrders()
  } catch (e: unknown) {
    assignError.value = formatApiError(e, 'Could not assign driver')
  } finally {
    assignSaving.value = false
  }
}

async function quickVerifyDriver(driver: DriverRow, action: 'approve' | 'reject') {
  const id = Number(driver.id ?? 0)
  if (!id) return
  try {
    await logisticsAdminApi.verifyDriver(id, { action })
    toastSuccess(action === 'approve' ? `${displayName(driver)} verified` : `${displayName(driver)} rejected`)
    await load()
  } catch (e: unknown) {
    toastError(formatApiError(e, `Failed to ${action} driver`))
  }
}

async function loadPendingOrders() {
  pendingOrdersLoading.value = true
  pendingOrdersError.value = ''
  try {
    const { data } = await logisticsAdminApi.listPendingOrders()
    pendingOrders.value = normalizeList(data)
  } catch (e: unknown) {
    pendingOrdersError.value = formatApiError(e, 'Failed to load pending dispatch queue')
    pendingOrders.value = []
  } finally {
    pendingOrdersLoading.value = false
  }
}

// ML Non-Express Wave Planner state
const waveSettings = reactive({
  non_express_wave_hours: '10:00,14:00,17:30',
  non_express_max_stops_per_route: 12,
  non_express_cluster_radius_km: 3.5,
  non_express_auto_dispatch: true,
})
const autoDispatchSaving = ref(false)
const selectedWaveSlot = ref('')

const planForm = reactive({
  wave_label: '',
  cluster_radius_km: 3.5,
  max_stops_per_route: 12,
})
const planning = ref(false)
const dispatching = ref(false)
const plannerError = ref('')
const dispatchMessage = ref('')
const planResponse = ref<MlPlanRoutesResponse | null>(null)
const riderOverrides = reactive<Record<string, number>>({})
const expandedClusters = reactive<Record<number, boolean>>({})

const mlRoutesLoading = ref(false)
const mlRoutesError = ref('')
const recentMlRoutes = ref<MlDispatchedRoute[]>([])

// Owned EV Fleet edit modal state
const showFleetModal = ref(false)
const editingDriver = ref<DriverRow | null>(null)
const fleetModalSaving = ref(false)
const fleetModalError = ref('')
const fleetEditForm = reactive<{
  is_company_fleet: boolean
  fleet_role: FleetRole
  energy_type: EnergyType
}>({
  is_company_fleet: false,
  fleet_role: 'organic',
  energy_type: 'fuel',
})

const statusOptions = [
  { value: 'all', text: 'All statuses' },
  { value: 'pending', text: 'Pending' },
  { value: 'active', text: 'Active' },
  { value: 'inactive', text: 'Inactive' },
  { value: 'rejected', text: 'Rejected' },
]

const fleetRoleFilterOptions = [
  { value: 'all', text: 'All fleet roles' },
  { value: 'ev_tricycle_batch', text: 'EV Tricycle Batch' },
  { value: 'ev_bike_express', text: 'EV Bike Express' },
  { value: 'organic', text: 'Organic' },
]

const fleetRoleOptions: Array<{ value: FleetRole; text: string }> = [
  { value: 'organic', text: 'Organic (Marketplace)' },
  { value: 'ev_bike_express', text: 'EV Bike Express' },
  { value: 'ev_tricycle_batch', text: 'EV Tricycle Batch' },
]

const energyTypeOptions: Array<{ value: EnergyType; text: string }> = [
  { value: 'fuel', text: 'Fuel (Petrol / Diesel)' },
  { value: 'gas', text: 'Gas / LPG' },
  { value: 'ev', text: 'Electric (EV)' },
]

const zoneOptions = computed(() => {
  const opts: Array<{ value: string; text: string }> = [{ value: 'all', text: 'All zones' }]
  for (const z of zones.value) {
    const label = (z.name || z.code || z.id) ? `${z.name ?? z.code ?? z.id}` : 'Zone'
    const value = String(z.code ?? z.id ?? '')
    if (value) opts.push({ value, text: label })
  }
  return opts
})

const driverFields = [
  { key: 'id', label: 'ID' },
  { key: 'user', label: 'Driver' },
  { key: 'fleet_role', label: 'EV Fleet & Energy' },
  { key: 'status', label: 'Status' },
  { key: 'verification_status', label: 'Verification' },
  { key: 'actions', label: 'Actions' },
]

const stopFields = [
  { key: 'seq', label: '#' },
  { key: 'type', label: 'Type' },
  { key: 'order_number', label: 'Order' },
  { key: 'address', label: 'Address' },
  { key: 'leg_km', label: 'Leg' },
  { key: 'cum_eta_minutes', label: 'Cum. ETA' },
]

const mlRouteFields = [
  { key: 'id', label: 'Route' },
  { key: 'batch_wave_label', label: 'Wave' },
  { key: 'cluster_name', label: 'Neighborhood Cluster' },
  { key: 'vehicle_class', label: 'Vehicle' },
  { key: 'rider_name', label: 'Rider' },
  { key: 'planned_stop_count', label: 'Orders / Stops' },
  { key: 'total_distance_km', label: 'Distance' },
  { key: 'estimated_total_minutes', label: 'Est. ETA' },
  { key: 'route_score', label: 'Score' },
  { key: 'status', label: 'Status' },
  { key: 'created_at', label: 'Created' },
]

const configuredWaveSlots = computed(() => {
  return waveSettings.non_express_wave_hours
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
})

const plannedClusters = computed<MlPlannedCluster[]>(() => planResponse.value?.clusters ?? [])

const previewOrderCount = computed(() => {
  if (!planResponse.value) return 0
  return (
    planResponse.value.pending_order_count ??
    planResponse.value.total_orders ??
    plannedClusters.value.reduce((acc, c) => acc + (c.order_ids?.length ?? 0), 0)
  )
})

const previewClusterCount = computed(() => {
  if (!planResponse.value) return 0
  return planResponse.value.cluster_count ?? planResponse.value.clusters_count ?? plannedClusters.value.length
})

const evBikeCount = computed(
  () => drivers.value.filter((d) => normalizeFleetRole(d.fleet_role) === 'ev_bike_express').length
)
const evTricycleCount = computed(
  () => drivers.value.filter((d) => normalizeFleetRole(d.fleet_role) === 'ev_tricycle_batch').length
)
const companyFleetCount = computed(() => drivers.value.filter((d) => Boolean(d.is_company_fleet)).length)

function normalizeList(data: unknown): DriverRow[] {
  if (Array.isArray(data)) return data as DriverRow[]
  const obj = data as { results?: unknown[] }
  return (obj?.results ?? []) as DriverRow[]
}

function normalizeFleetRole(val: unknown): FleetRole {
  const s = String(val ?? '').trim().toLowerCase()
  if (s === 'ev_bike_express' || s === 'ev_tricycle_batch') return s
  return 'organic'
}

function normalizeEnergyType(val: unknown): EnergyType {
  const s = String(val ?? '').trim().toLowerCase()
  if (s === 'ev' || s === 'gas') return s
  return 'fuel'
}

function fleetRoleLabel(val: unknown): string {
  const r = normalizeFleetRole(val)
  if (r === 'ev_bike_express') return 'EV Bike Express'
  if (r === 'ev_tricycle_batch') return 'EV Tricycle Batch'
  return 'Organic'
}

function fleetRoleVariant(val: unknown): 'info' | 'success' | 'secondary' {
  const r = normalizeFleetRole(val)
  if (r === 'ev_bike_express') return 'info'
  if (r === 'ev_tricycle_batch') return 'success'
  return 'secondary'
}

function energyLabel(val: unknown): string {
  const e = normalizeEnergyType(val)
  if (e === 'ev') return 'EV'
  if (e === 'gas') return 'Gas'
  return 'Fuel'
}

function energyVariant(val: unknown): 'success' | 'warning' | 'light' {
  const e = normalizeEnergyType(val)
  if (e === 'ev') return 'success'
  if (e === 'gas') return 'warning'
  return 'light'
}

function scoreVariant(score: unknown): 'success' | 'warning' | 'secondary' {
  const n = Number(score ?? 0)
  if (n >= 80) return 'success'
  if (n >= 60) return 'warning'
  return 'secondary'
}

function routeStatusVariant(val: unknown): 'success' | 'primary' | 'warning' | 'danger' | 'secondary' {
  const s = String(val ?? '').toLowerCase()
  if (s === 'completed' || s === 'delivered') return 'success'
  if (s === 'assigned' || s === 'in_progress' || s === 'active') return 'primary'
  if (s === 'cancelled' || s === 'failed') return 'danger'
  if (s === 'planned' || s === 'pending') return 'warning'
  return 'secondary'
}

function formatKm(val: unknown): string {
  const n = Number(val ?? 0)
  return Number.isFinite(n) ? n.toFixed(1) : '0.0'
}

function formatVehicleClass(val: unknown): string {
  const s = String(val ?? '').trim()
  if (!s) return 'EV Tricycle'
  return s.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase())
}

function formatDateTime(val: unknown): string {
  if (!val) return '—'
  const d = new Date(String(val))
  if (Number.isNaN(d.getTime())) return String(val)
  return d.toLocaleString()
}

function personRecord(driver: unknown): Record<string, unknown> {
  const row = (driver ?? {}) as Record<string, unknown>
  const user = (row.user ?? {}) as Record<string, unknown>
  return { ...row, ...user }
}

function displayName(driver: unknown): string {
  const user = personRecord(driver)
  const full = String(user.full_name ?? '').trim()
  if (full) return full
  const first = String(user.first_name ?? '').trim()
  const last = String(user.last_name ?? '').trim()
  const joined = [first, last].filter(Boolean).join(' ').trim()
  return joined || String(user.username ?? user.phone_number ?? '—')
}

function displayPhone(driver: unknown): string {
  const user = personRecord(driver)
  const phone = String(user.phone_number ?? '').trim()
  return phone || '—'
}

function matchesQuery(driver: DriverRow, query: string): boolean {
  const qq = query.trim().toLowerCase()
  if (!qq) return true
  const name = displayName(driver).toLowerCase()
  const phone = displayPhone(driver).toLowerCase()
  return name.includes(qq) || phone.includes(qq)
}

const filteredDrivers = computed(() => {
  const roleFilter = fleetRoleFilter.value
  return drivers.value.filter((d) => {
    if (roleFilter !== 'all' && normalizeFleetRole(d.fleet_role) !== roleFilter) return false
    return true
  })
})

const sortedRidersForOverride = computed(() => {
  return [...drivers.value]
    .filter((d) => typeof d.id === 'number' && d.id > 0)
    .sort((a, b) => {
      const score = (d: DriverRow) => {
        const role = normalizeFleetRole(d.fleet_role)
        if (role === 'ev_tricycle_batch') return 0
        if (d.is_company_fleet && normalizeEnergyType(d.energy_type) === 'ev') return 1
        if (role === 'ev_bike_express') return 2
        return 3
      }
      return score(a) - score(b)
    })
})

function riderOverrideOptions(cluster: MlPlannedCluster): Array<{ value: number; text: string }> {
  const recLabel = cluster.recommended_rider_name
    ? `Auto / Recommended (${cluster.recommended_rider_name})`
    : cluster.recommended_rider_id
      ? `Auto / Recommended (Driver #${cluster.recommended_rider_id})`
      : 'Auto / Recommended'
  const opts: Array<{ value: number; text: string }> = [{ value: 0, text: recLabel }]
  for (const d of sortedRidersForOverride.value) {
    const id = Number(d.id)
    if (!id) continue
    const roleTag = fleetRoleLabel(d.fleet_role)
    const energyTag = energyLabel(d.energy_type)
    opts.push({
      value: id,
      text: `${displayName(d)} (#${id} · ${roleTag} · ${energyTag})`,
    })
  }
  return opts
}

function selectWaveSlot(slot: string) {
  selectedWaveSlot.value = slot
  const today = new Date().toISOString().slice(0, 10)
  planForm.wave_label = `${today} ${slot}`
}

function toggleClusterStops(clusterIndex: number) {
  expandedClusters[clusterIndex] = !expandedClusters[clusterIndex]
}

async function loadWaveSettings() {
  try {
    const { data } = await logisticsAdminApi.getSettings()
    if (!data) return
    waveSettings.non_express_wave_hours = data.non_express_wave_hours ?? '10:00,14:00,17:30'
    waveSettings.non_express_max_stops_per_route = data.non_express_max_stops_per_route ?? 12
    waveSettings.non_express_cluster_radius_km = data.non_express_cluster_radius_km ?? 3.5
    waveSettings.non_express_auto_dispatch = data.non_express_auto_dispatch ?? true
    planForm.cluster_radius_km = waveSettings.non_express_cluster_radius_km
    planForm.max_stops_per_route = waveSettings.non_express_max_stops_per_route
  } catch {
    // Keep defaults if settings endpoint is temporarily unavailable.
  }
}

async function toggleAutoDispatch(val: unknown) {
  const nextVal = Boolean(val)
  const prevVal = waveSettings.non_express_auto_dispatch
  waveSettings.non_express_auto_dispatch = nextVal
  autoDispatchSaving.value = true
  try {
    await logisticsAdminApi.updateSettings({ non_express_auto_dispatch: nextVal })
    toastSuccess(nextVal ? 'Daily wave auto-dispatch enabled' : 'Daily wave auto-dispatch paused')
  } catch (e: unknown) {
    waveSettings.non_express_auto_dispatch = prevVal
    toastError(formatApiError(e, 'Failed to update auto-dispatch setting'))
  } finally {
    autoDispatchSaving.value = false
  }
}

async function previewMlRoutes() {
  planning.value = true
  plannerError.value = ''
  dispatchMessage.value = ''
  try {
    const payload = {
      ...(planForm.wave_label.trim() ? { wave_label: planForm.wave_label.trim() } : {}),
      cluster_radius_km: Number(planForm.cluster_radius_km) || waveSettings.non_express_cluster_radius_km,
      max_stops_per_route: Number(planForm.max_stops_per_route) || waveSettings.non_express_max_stops_per_route,
    }
    const { data } = await adminPlanMlRoutes(payload)
    planResponse.value = data ?? { clusters: [] }
    // Reset rider overrides & expand first cluster by default for quick inspection
    for (const key of Object.keys(riderOverrides)) {
      delete riderOverrides[key]
    }
    for (const key of Object.keys(expandedClusters)) {
      delete expandedClusters[Number(key)]
    }
    for (const cl of planResponse.value.clusters ?? []) {
      riderOverrides[String(cl.cluster_index)] = 0
      if (cl.cluster_index === 0) {
        expandedClusters[cl.cluster_index] = true
      }
    }
    toastSuccess(`Planned ${previewClusterCount.value} tricycle route(s) for ${previewOrderCount.value} order(s)`)
  } catch (e: unknown) {
    plannerError.value = formatApiError(e, 'Failed to preview ML wave routes')
    toastError(plannerError.value)
  } finally {
    planning.value = false
  }
}

async function dispatchMlWave() {
  dispatching.value = true
  plannerError.value = ''
  dispatchMessage.value = ''
  try {
    const overridesPayload: Record<string, number> = {}
    for (const [clusterKey, riderId] of Object.entries(riderOverrides)) {
      if (Number(riderId) > 0) {
        overridesPayload[clusterKey] = Number(riderId)
      }
    }
    const waveLabel = planForm.wave_label.trim() || planResponse.value?.wave_label || ''
    const { data } = await adminDispatchMlRoutes({
      ...(waveLabel ? { wave_label: waveLabel } : {}),
      cluster_radius_km: Number(planForm.cluster_radius_km) || waveSettings.non_express_cluster_radius_km,
      max_stops_per_route: Number(planForm.max_stops_per_route) || waveSettings.non_express_max_stops_per_route,
      ...(Object.keys(overridesPayload).length ? { rider_overrides: overridesPayload } : {}),
    })
    const created = data?.dispatched_count ?? data?.routes_created ?? data?.routes?.length ?? 0
    dispatchMessage.value =
      created > 0
        ? `Dispatched ${created} ML electric tricycle route(s) for wave ${waveLabel || 'current'}.`
        : 'No pending non-express orders were available to dispatch.'
    toastSuccess(dispatchMessage.value)
    planResponse.value = null
    await loadMlRoutes()
  } catch (e: unknown) {
    plannerError.value = formatApiError(e, 'Failed to dispatch ML wave routes')
    toastError(plannerError.value)
  } finally {
    dispatching.value = false
  }
}

async function loadMlRoutes() {
  mlRoutesLoading.value = true
  mlRoutesError.value = ''
  try {
    const { data } = await adminListMlRoutes({ limit: 30 })
    recentMlRoutes.value = data?.results ?? data?.routes ?? []
  } catch (e: unknown) {
    mlRoutesError.value = formatApiError(e, 'Failed to load recent ML wave routes')
    recentMlRoutes.value = []
  } finally {
    mlRoutesLoading.value = false
  }
}

function openFleetModal(driver: DriverRow) {
  editingDriver.value = driver
  fleetModalError.value = ''
  fleetEditForm.is_company_fleet = Boolean(driver.is_company_fleet)
  fleetEditForm.fleet_role = normalizeFleetRole(driver.fleet_role)
  fleetEditForm.energy_type = normalizeEnergyType(driver.energy_type)
  showFleetModal.value = true
}

function resetFleetModal() {
  editingDriver.value = null
  fleetModalError.value = ''
}

function onModalFleetRoleChange(nextRole: unknown) {
  const role = normalizeFleetRole(nextRole)
  if (role === 'ev_bike_express' || role === 'ev_tricycle_batch') {
    fleetEditForm.is_company_fleet = true
    fleetEditForm.energy_type = 'ev'
  }
}

async function saveDriverFleetRole(event: Event) {
  event.preventDefault()
  const id = Number(editingDriver.value?.id)
  if (!id) return
  fleetModalSaving.value = true
  fleetModalError.value = ''
  try {
    await logisticsAdminApi.updateDriver(id, {
      is_company_fleet: fleetEditForm.is_company_fleet,
      fleet_role: fleetEditForm.fleet_role,
      energy_type: fleetEditForm.energy_type,
    })
    showFleetModal.value = false
    toastSuccess('Driver EV fleet role updated')
    await load()
  } catch (e: unknown) {
    fleetModalError.value = formatApiError(e, 'Failed to update driver fleet role')
    toastError(fleetModalError.value)
  } finally {
    fleetModalSaving.value = false
  }
}

async function loadZones() {
  try {
    const { data } = await logisticsAdminApi.listZones()
    const list = normalizeList(data) as Array<Record<string, unknown>>
    zones.value = list.map((z) => ({
      id: typeof z.id === 'number' ? z.id : Number(z.id),
      name: typeof z.name === 'string' ? z.name : undefined,
      code: typeof z.code === 'string' ? z.code : undefined,
    }))
  } catch {
    zones.value = []
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const params: { zone?: string } = {}
    if (zone.value !== 'all') params.zone = zone.value
    const { data } = await logisticsAdminApi.listDrivers(params)
    drivers.value = normalizeList(data)
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to load drivers')
    drivers.value = []
    toastError(error.value)
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await Promise.all([loadZones(), loadWaveSettings(), loadMlRoutes(), loadPendingOrders(), load()])
})
</script>
