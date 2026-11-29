<template>
  <VerticalLayout>
    <b-row>
      <b-col>
        <b-card title="Follow-ups">
          <p class="text-muted">
            Abandoned carts (no checkout), delayed orders, and cancellations for client-manager follow-up.
          </p>
          <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
            <b-form-input
              v-model="search"
              placeholder="Search buyer / summary..."
              class="w-auto"
              style="max-width: 220px"
              @keyup.enter="load"
            />
            <b-form-select v-model="kindFilter" :options="kindOptions" class="w-auto" @change="load" />
            <b-form-select v-model="statusFilter" :options="statusOptions" class="w-auto" @change="load" />
            <b-button variant="outline-secondary" size="sm" :disabled="syncing" @click="syncThenLoad">
              {{ syncing ? 'Syncing…' : 'Sync now' }}
            </b-button>
            <b-button variant="primary" @click="load">Refresh</b-button>
          </div>
          <b-table v-if="items.length" :items="items" :fields="fields" striped responsive>
            <template #cell(kind)="row">
              <b-badge :variant="kindVariant(row.item.kind)">{{ kindLabel(row.item.kind) }}</b-badge>
            </template>
            <template #cell(buyer)="row">
              <div>{{ row.item.buyer_name || '—' }}</div>
              <div class="text-muted small">{{ row.item.buyer_phone || `user #${row.item.user_id}` }}</div>
            </template>
            <template #cell(actions)="row">
              <b-button
                v-if="row.item.order_id"
                size="sm"
                variant="outline-primary"
                class="me-1"
                :to="{ name: 'admin.orders.detail', params: { id: String(row.item.order_id) } }"
              >
                Order
              </b-button>
              <b-button
                v-if="row.item.status !== 'resolved'"
                size="sm"
                variant="outline-success"
                class="me-1"
                @click="openResolve(row.item)"
              >
                Resolve
              </b-button>
              <b-button size="sm" variant="outline-secondary" @click="openNote(row.item)">Note</b-button>
            </template>
          </b-table>
          <p v-else-if="loading" class="text-muted">Loading…</p>
          <p v-else-if="error" class="text-danger">{{ error }}</p>
          <EmptyState v-else />
          <p v-if="items.length" class="text-muted small mt-2">Showing {{ items.length }} case(s)</p>
        </b-card>
      </b-col>
    </b-row>

    <b-modal v-model="showResolve" title="Resolve follow-up" @ok="submitResolve">
      <b-form-group label="Note">
        <b-form-textarea v-model="noteDraft" rows="3" />
      </b-form-group>
    </b-modal>
    <b-modal v-model="showNote" title="Update note" @ok="submitNote">
      <b-form-group label="Note">
        <b-form-textarea v-model="noteDraft" rows="3" />
      </b-form-group>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import EmptyState from '@/components/EmptyState.vue'
import { onMounted, ref } from 'vue'
import { followUpsAdminApi, type OpsFollowUp } from '@/api/followUps'

const search = ref('')
const kindFilter = ref('all')
const statusFilter = ref('open')
const kindOptions = [
  { value: 'all', text: 'All kinds' },
  { value: 'abandoned_cart', text: 'No checkout' },
  { value: 'delayed', text: 'Delayed' },
  { value: 'cancelled', text: 'Cancelled' },
]
const statusOptions = [
  { value: 'open', text: 'Open' },
  { value: 'in_progress', text: 'In progress' },
  { value: 'resolved', text: 'Resolved' },
  { value: 'all', text: 'All statuses' },
]
const items = ref<OpsFollowUp[]>([])
const loading = ref(false)
const syncing = ref(false)
const error = ref('')
const fields = [
  { key: 'id', label: 'ID' },
  { key: 'kind', label: 'Kind' },
  { key: 'buyer', label: 'Buyer' },
  { key: 'title', label: 'Title' },
  { key: 'summary', label: 'Summary' },
  { key: 'status', label: 'Status' },
  { key: 'detected_at', label: 'Detected' },
  { key: 'actions', label: 'Actions' },
]

const showResolve = ref(false)
const showNote = ref(false)
const selected = ref<OpsFollowUp | null>(null)
const noteDraft = ref('')

function kindLabel(kind?: string) {
  switch (kind) {
    case 'abandoned_cart':
      return 'No checkout'
    case 'delayed':
      return 'Delayed'
    case 'cancelled':
      return 'Cancelled'
    default:
      return kind || '—'
  }
}
function kindVariant(kind?: string) {
  switch (kind) {
    case 'abandoned_cart':
      return 'warning'
    case 'delayed':
      return 'danger'
    case 'cancelled':
      return 'secondary'
    default:
      return 'light'
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await followUpsAdminApi.list({
      kind: kindFilter.value,
      status: statusFilter.value,
      q: search.value.trim() || undefined,
    })
    items.value = data.results ?? []
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Failed to load'
    items.value = []
  } finally {
    loading.value = false
  }
}

async function syncThenLoad() {
  syncing.value = true
  try {
    await followUpsAdminApi.sync()
    await load()
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Sync failed'
  } finally {
    syncing.value = false
  }
}

function openResolve(row: OpsFollowUp) {
  selected.value = row
  noteDraft.value = row.note || ''
  showResolve.value = true
}
function openNote(row: OpsFollowUp) {
  selected.value = row
  noteDraft.value = row.note || ''
  showNote.value = true
}

async function submitResolve() {
  if (!selected.value) return
  await followUpsAdminApi.patch(selected.value.id, {
    status: 'resolved',
    note: noteDraft.value,
  })
  await load()
}
async function submitNote() {
  if (!selected.value) return
  await followUpsAdminApi.patch(selected.value.id, { note: noteDraft.value })
  await load()
}

onMounted(() => {
  void syncThenLoad()
})
</script>
