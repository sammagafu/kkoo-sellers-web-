<template>
  <VerticalLayout>
    <b-card title="Hotel operations">
      <p class="text-muted mb-4">
        Rooms and services use the same menu as food. Confirm stays with a ready time so guests see when the room will be ready — same flow as the business app.
      </p>
      <b-row class="g-3 mb-4">
        <b-col md="6">
          <b-card body-class="d-flex flex-column gap-2" class="h-100 border shadow-sm">
            <Icon icon="solar:bed-broken" class="fs-2 text-warning" />
            <h6 class="mb-0">Menu & rooms</h6>
            <p class="small text-muted mb-0">Rooms and services appear as menu categories/items.</p>
            <router-link :to="{ name: 'seller.menu' }" class="btn btn-sm btn-primary mt-auto">Hotel menu</router-link>
          </b-card>
        </b-col>
        <b-col md="6">
          <b-card body-class="d-flex flex-column gap-2" class="h-100 border shadow-sm">
            <Icon icon="solar:clock-circle-broken" class="fs-2 text-warning" />
            <h6 class="mb-0">Typical room ready time</h6>
            <p class="small text-muted mb-0">
              Minutes after you confirm. Used if you skip picking a time. Currently
              <strong>{{ typicalReady }} min</strong>.
            </p>
            <router-link :to="{ name: 'seller.profile' }" class="btn btn-sm btn-outline-primary mt-auto">Edit profile</router-link>
          </b-card>
        </b-col>
      </b-row>

      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <h6 class="mb-0">Reservations</h6>
        <b-form-select v-model="statusFilter" :options="statusOptions" class="w-auto" size="sm" />
        <b-button size="sm" variant="outline-primary" :disabled="loading" @click="load">
          {{ loading ? 'Loading…' : 'Refresh' }}
        </b-button>
      </div>
      <p v-if="error" class="text-danger small">{{ error }}</p>
      <p v-else-if="loading && !rows.length" class="text-muted">Loading stays…</p>
      <p v-else-if="!rows.length" class="text-muted">No stays yet. Guest bookings appear here.</p>
      <div v-else class="d-flex flex-column gap-3">
        <b-card v-for="row in rows" :key="String(row.id)" class="border shadow-sm">
          <div class="d-flex flex-wrap justify-content-between gap-2">
            <div>
              <strong>{{ guestName(row) }}</strong>
              <span class="text-muted small ms-2">{{ row.status }}</span>
              <p class="small text-muted mb-0">
                {{ formatDate(row.check_in_date || row.check_in) }} → {{ formatDate(row.check_out_date || row.check_out) }}
                <span v-if="row.estimated_ready_at"> · ready {{ formatDate(row.estimated_ready_at) }}</span>
              </p>
            </div>
            <div class="d-flex flex-wrap gap-1">
              <b-button
                v-if="row.status === 'pending' || row.status === 'confirmed'"
                size="sm"
                variant="outline-primary"
                :disabled="updatingId === row.id"
                @click="openReady(row)"
              >
                {{ row.status === 'pending' ? 'Confirm' : 'Ready time' }}
              </b-button>
              <b-button
                v-if="row.status === 'confirmed'"
                size="sm"
                variant="outline-success"
                :disabled="updatingId === row.id"
                @click="checkIn(row)"
              >
                Check in
              </b-button>
              <b-button
                v-if="row.status === 'checked_in'"
                size="sm"
                variant="outline-secondary"
                :disabled="updatingId === row.id"
                @click="checkOut(row)"
              >
                Check out
              </b-button>
            </div>
          </div>
        </b-card>
      </div>
    </b-card>

    <b-modal v-model="showReady" title="When will the room be ready?" @ok.prevent="submitReady">
      <p class="text-muted small">The guest sees this time in the app.</p>
      <div class="d-flex flex-wrap gap-2 mb-3">
        <b-button
          v-for="m in readyOptions"
          :key="m"
          size="sm"
          :variant="readyMinutes === m ? 'primary' : 'outline-primary'"
          @click="readyMinutes = m"
        >
          {{ m === 0 ? 'Ready now' : `${m} min` }}
        </b-button>
      </div>
      <template #footer>
        <b-button variant="secondary" @click="showReady = false">Cancel</b-button>
        <b-button variant="primary" :disabled="updatingId != null" @click="submitReady">
          Confirm and tell the guest
        </b-button>
      </template>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import { Icon } from '@iconify/vue'
import { authApi, superAppApi } from '@/api'
import { formatApiError } from '@/utils/formatApiError'

const readyOptions = [0, 15, 30, 45, 60, 90, 120]
const statusOptions = [
  { value: '', text: 'All' },
  { value: 'pending', text: 'Pending' },
  { value: 'confirmed', text: 'Confirmed' },
  { value: 'checked_in', text: 'Checked in' },
  { value: 'completed', text: 'Completed' },
  { value: 'cancelled', text: 'Cancelled' },
]

const rows = ref<Record<string, unknown>[]>([])
const loading = ref(false)
const error = ref('')
const statusFilter = ref('')
const typicalReady = ref(30)
const showReady = ref(false)
const readyMinutes = ref(30)
const activeRow = ref<Record<string, unknown> | null>(null)
const updatingId = ref<number | null>(null)

function guestName(row: Record<string, unknown>) {
  return String(row.guest_name || row.guest || 'Guest')
}

function formatDate(v: unknown) {
  if (!v) return '—'
  const d = new Date(String(v))
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString()
}

function rowId(row: Record<string, unknown>) {
  return Number(row.id) || 0
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await superAppApi.listSellerHotelReservations(
      statusFilter.value ? { status: statusFilter.value } : undefined,
    )
    rows.value = data?.results ?? []
  } catch (e) {
    error.value = formatApiError(e, 'Could not load reservations')
  } finally {
    loading.value = false
  }
}

async function loadTypical() {
  try {
    const { data } = await authApi.getSellerProfile()
    const n = Number((data as { prep_time_minutes?: number })?.prep_time_minutes)
    if (Number.isFinite(n) && n >= 0) typicalReady.value = n
  } catch {
    /* keep default */
  }
}

function openReady(row: Record<string, unknown>) {
  activeRow.value = row
  readyMinutes.value = typicalReady.value
  showReady.value = true
}

async function submitReady() {
  const row = activeRow.value
  const id = row ? rowId(row) : 0
  if (!id) return
  updatingId.value = id
  error.value = ''
  try {
    const body: { ready_in_minutes: number; status?: string } = { ready_in_minutes: readyMinutes.value }
    if (row?.status === 'pending') body.status = 'confirmed'
    await superAppApi.updateSellerHotelReservation(id, body)
    showReady.value = false
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Could not update ready time')
  } finally {
    updatingId.value = null
  }
}

async function checkIn(row: Record<string, unknown>) {
  const id = rowId(row)
  if (!id) return
  updatingId.value = id
  try {
    await superAppApi.checkInSellerHotelReservation(id)
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Check-in failed')
  } finally {
    updatingId.value = null
  }
}

async function checkOut(row: Record<string, unknown>) {
  const id = rowId(row)
  if (!id) return
  updatingId.value = id
  try {
    await superAppApi.checkOutSellerHotelReservation(id)
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Check-out failed')
  } finally {
    updatingId.value = null
  }
}

onMounted(() => {
  void loadTypical()
  void load()
})
</script>
