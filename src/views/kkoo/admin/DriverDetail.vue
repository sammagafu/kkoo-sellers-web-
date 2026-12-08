<template>
  <VerticalLayout>
    <b-card v-if="error && !driver" class="mb-0">
      <p class="text-danger mb-0">{{ error }}</p>
      <b-button variant="outline-secondary" class="mt-2" :to="{ name: 'admin.logistics' }">Back to Logistics</b-button>
    </b-card>

    <template v-else-if="driver">
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <b-button variant="outline-secondary" size="sm" :to="{ name: 'admin.logistics' }">Back to Logistics</b-button>
      </div>

      <b-card :title="driverName" class="mb-4">
        <b-list-group>
          <b-list-group-item><strong>Driver ID</strong> {{ driver.id ?? '—' }}</b-list-group-item>
          <b-list-group-item><strong>User</strong> {{ driverName }}</b-list-group-item>
          <b-list-group-item><strong>Phone</strong> {{ driverPhone }}</b-list-group-item>
          <b-list-group-item><strong>Status</strong> {{ driver.status ?? '—' }}</b-list-group-item>
          <b-list-group-item>
            <strong>Verification</strong>
            <b-badge :variant="verificationVariant" class="ms-2">{{ driver.verification_status ?? 'pending' }}</b-badge>
          </b-list-group-item>
          <b-list-group-item>
            <strong>Vehicle &amp; Fleet</strong>
            <span class="ms-2 text-capitalize">{{ driver.vehicle_type ?? '—' }}</span>
            <b-badge :variant="fleetRoleVariant(driver.fleet_role)" class="ms-2">
              {{ fleetRoleLabel(driver.fleet_role) }}
            </b-badge>
            <b-badge v-if="driver.is_company_fleet" variant="dark" class="ms-1">Company Fleet</b-badge>
            <b-badge :variant="energyVariant(driver.energy_type)" class="ms-1">
              {{ energyLabel(driver.energy_type) }}
            </b-badge>
          </b-list-group-item>
          <b-list-group-item v-if="driver.rejection_reason"><strong>Rejection reason</strong> {{ driver.rejection_reason }}</b-list-group-item>
        </b-list-group>

        <div class="mt-3">
          <b-button size="sm" variant="outline-success" class="me-2" :disabled="saving" @click="verify('approve')">Approve driver</b-button>
          <b-button size="sm" variant="outline-danger" :disabled="saving" @click="showRejectModal = true">Reject driver</b-button>
        </div>

        <b-alert v-if="verifyError" variant="danger" show class="mt-3 mb-0">{{ verifyError }}</b-alert>

        <b-modal v-model="showRejectModal" title="Reject driver" @ok="onRejectOk" @hidden="rejectReason = ''; verifyError = ''">
          <b-form-group label="Rejection reason (required)">
            <b-form-textarea v-model="rejectReason" rows="3" placeholder="Why is this driver application declined?" />
          </b-form-group>
        </b-modal>
      </b-card>

      <b-card title="Owned EV Fleet &amp; Energy" class="mb-4">
        <p class="text-muted small mb-3">
          Configure whether this rider operates a KKOO-owned EV vehicle and which dispatch pool they belong to:
          <strong>EV Bike Express</strong> (instant express deliveries), <strong>EV Tricycle Batch</strong> (ML non-express waves), or <strong>Organic</strong> (marketplace).
        </p>
        <b-form @submit.prevent="saveFleetSettings">
          <b-row class="align-items-end">
            <b-col md="4">
              <b-form-group label="Fleet Role" label-for="driver-fleet-role">
                <b-form-select
                  id="driver-fleet-role"
                  v-model="fleetForm.fleet_role"
                  :options="fleetRoleOptions"
                  @update:model-value="onFleetRoleChange"
                />
              </b-form-group>
            </b-col>
            <b-col md="4">
              <b-form-group label="Energy Type" label-for="driver-energy-type">
                <b-form-select
                  id="driver-energy-type"
                  v-model="fleetForm.energy_type"
                  :options="energyTypeOptions"
                />
              </b-form-group>
            </b-col>
            <b-col md="4">
              <b-form-group label="Ownership" label-for="driver-company-fleet">
                <b-form-checkbox id="driver-company-fleet" v-model="fleetForm.is_company_fleet" switch>
                  Company-owned EV fleet
                </b-form-checkbox>
              </b-form-group>
            </b-col>
          </b-row>
          <div class="d-flex flex-wrap align-items-center gap-2 mt-2">
            <b-button type="submit" variant="primary" size="sm" :disabled="fleetSaving">
              {{ fleetSaving ? 'Saving…' : 'Save fleet role' }}
            </b-button>
          </div>
          <b-alert v-if="fleetSaveError" variant="danger" show class="mt-2 mb-0">{{ fleetSaveError }}</b-alert>
        </b-form>
      </b-card>

      <b-card no-body>
        <b-tabs card>
          <b-tab title="Documents">
            <div class="p-3">
              <p v-if="docsError" class="text-danger mb-2">{{ docsError }}</p>
              <b-table
                v-if="documents.length"
                :items="documents"
                :fields="docFields"
                striped
                responsive
              >
                <template #cell(file_url)="row">
                  <a v-if="row.item.file_url" :href="String(row.item.file_url)" target="_blank" rel="noopener">View</a>
                  <span v-else>—</span>
                </template>
              </b-table>
              <p v-else-if="docsLoading" class="text-muted mb-0">Loading…</p>
              <p v-else class="text-muted mb-0">No documents.</p>
            </div>
          </b-tab>

          <b-tab title="Payouts">
            <div class="p-3">
              <p v-if="payoutError" class="text-danger mb-2">{{ payoutError }}</p>
              <b-table
                v-if="payouts.length"
                :items="payouts"
                :fields="payoutFields"
                striped
                responsive
              >
                <template #cell(amount)="row">
                  <span>{{ Number(row.item.amount ?? 0).toLocaleString() }}</span>
                </template>
                <template #cell(created_at)="row">
                  <span :title="formatExactDateTime(row.item.created_at)">{{ formatRelativeTime(row.item.created_at) }}</span>
                </template>
              </b-table>
              <p v-else-if="payoutLoading" class="text-muted mb-0">Loading…</p>
              <p v-else class="text-muted mb-0">No payouts.</p>
            </div>
          </b-tab>
        </b-tabs>
      </b-card>
    </template>

    <p v-else-if="loading" class="text-muted">Loading…</p>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { logisticsAdminApi, type EnergyType, type FleetRole } from '@/api'
import { formatApiError } from '@/utils/formatApiError'
import { toastError, toastSuccess } from '@/utils/toast'
import { formatExactDateTime, formatRelativeTime } from '@/utils/humanFormat'

const route = useRoute()
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const verifyError = ref('')

const driver = ref<Record<string, unknown> | null>(null)
const showRejectModal = ref(false)
const rejectReason = ref('')

const fleetSaving = ref(false)
const fleetSaveError = ref('')
const fleetForm = reactive<{
  is_company_fleet: boolean
  fleet_role: FleetRole
  energy_type: EnergyType
}>({
  is_company_fleet: false,
  fleet_role: 'organic',
  energy_type: 'fuel',
})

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

function onFleetRoleChange(nextRole: unknown) {
  const role = normalizeFleetRole(nextRole)
  if (role === 'ev_bike_express' || role === 'ev_tricycle_batch') {
    fleetForm.is_company_fleet = true
    fleetForm.energy_type = 'ev'
  }
}

const docsLoading = ref(false)
const docsError = ref('')
const documents = ref<Record<string, unknown>[]>([])

const payoutLoading = ref(false)
const payoutError = ref('')
const payouts = ref<Record<string, unknown>[]>([])

const docFields = [
  { key: 'id', label: 'ID' },
  { key: 'document_type', label: 'Type' },
  { key: 'status', label: 'Status' },
  { key: 'file_url', label: 'File' },
]

const payoutFields = [
  { key: 'id', label: 'ID' },
  { key: 'amount', label: 'Amount' },
  { key: 'method', label: 'Method' },
  { key: 'status', label: 'Status' },
  { key: 'created_at', label: 'Created' },
]

const driverName = computed(() => {
  const row = driver.value ?? {}
  const u = { ...row, ...((row.user ?? {}) as Record<string, unknown>) }
  const full = String(u.full_name ?? '').trim()
  if (full) return full
  const first = String(u.first_name ?? '').trim()
  const last = String(u.last_name ?? '').trim()
  const joined = [first, last].filter(Boolean).join(' ').trim()
  return joined || String(u.username ?? u.phone_number ?? 'Driver')
})

const driverPhone = computed(() => {
  const row = driver.value ?? {}
  const u = { ...row, ...((row.user ?? {}) as Record<string, unknown>) }
  return String(u.phone_number ?? '').trim() || '—'
})

const verificationVariant = computed(() => {
  const s = String(driver.value?.verification_status ?? '').toLowerCase()
  if (s === 'approved' || s === 'verified') return 'success'
  if (s === 'rejected' || s === 'declined') return 'danger'
  return 'warning'
})

function normalizeList(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data as Record<string, unknown>[]
  const obj = data as { results?: unknown[] }
  return (obj?.results ?? []) as Record<string, unknown>[]
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const id = Number(route.params.id)
    const { data } = await logisticsAdminApi.getDriver(id)
    driver.value = (data ?? {}) as Record<string, unknown>
    fleetForm.is_company_fleet = Boolean(driver.value.is_company_fleet)
    fleetForm.fleet_role = normalizeFleetRole(driver.value.fleet_role)
    fleetForm.energy_type = normalizeEnergyType(driver.value.energy_type)
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to load driver')
    driver.value = null
  } finally {
    loading.value = false
  }
}

async function loadDocuments() {
  docsLoading.value = true
  docsError.value = ''
  try {
    const id = Number(route.params.id)
    const { data } = await logisticsAdminApi.listDriverDocuments(id)
    documents.value = normalizeList(data)
  } catch (e: unknown) {
    docsError.value = formatApiError(e, 'Failed to load documents')
    documents.value = []
  } finally {
    docsLoading.value = false
  }
}

async function loadPayouts() {
  payoutLoading.value = true
  payoutError.value = ''
  try {
    const id = Number(route.params.id)
    const { data } = await logisticsAdminApi.listDriverPayouts(id)
    payouts.value = normalizeList(data)
  } catch (e: unknown) {
    payoutError.value = formatApiError(e, 'Failed to load payouts')
    payouts.value = []
  } finally {
    payoutLoading.value = false
  }
}

async function verify(action: 'approve' | 'reject', rejection_reason?: string) {
  verifyError.value = ''
  saving.value = true
  try {
    const id = Number(route.params.id)
    await logisticsAdminApi.verifyDriver(id, { action, ...(rejection_reason ? { rejection_reason } : {}) })
    await load()
    await Promise.all([loadDocuments(), loadPayouts()])
  } catch (e: unknown) {
    verifyError.value = formatApiError(e, 'Failed to verify driver')
  } finally {
    saving.value = false
  }
}

function onRejectOk() {
  const reason = rejectReason.value.trim()
  if (!reason) {
    verifyError.value = 'Rejection reason is required.'
    showRejectModal.value = true
    return
  }
  void verify('reject', reason)
}

async function saveFleetSettings() {
  fleetSaveError.value = ''
  fleetSaving.value = true
  try {
    const id = Number(route.params.id)
    await logisticsAdminApi.updateDriver(id, {
      is_company_fleet: fleetForm.is_company_fleet,
      fleet_role: fleetForm.fleet_role,
      energy_type: fleetForm.energy_type,
    })
    await load()
    toastSuccess('Driver EV fleet role updated')
  } catch (e: unknown) {
    fleetSaveError.value = formatApiError(e, 'Failed to update driver fleet role')
    toastError(fleetSaveError.value)
  } finally {
    fleetSaving.value = false
  }
}

onMounted(async () => {
  await load()
  await Promise.all([loadDocuments(), loadPayouts()])
})
</script>

