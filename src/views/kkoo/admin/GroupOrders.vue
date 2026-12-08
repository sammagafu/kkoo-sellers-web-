<template>
  <VerticalLayout>
    <KkooAdminTable
      title="Group Orders"
      subtitle="Shared group carts where friends order together. Carts without a merchant or created by staff automatically fall under KkooApp Store."
      :items="items"
      :columns="columns"
      :loading="loading"
      :error="error"
      :status-tabs="statusTabs"
      v-model:status-value="statusFilter"
      :search-keys="['share_code', 'store_name', 'creator_name', 'creator_phone', 'notes']"
      search-placeholder="Search code, store, creator…"
      default-sort-key="created_at"
      default-sort-dir="desc"
      export-filename="group-orders.csv"
      empty-title="No group orders yet"
      empty-message="Create a KkooApp Store group cart or wait for buyers to open one."
      @refresh="load"
      @clear-error="error = ''"
    >
      <template #toolbar-actions>
        <b-button size="sm" variant="primary" @click="openCreateModal">
          + New Group Order
        </b-button>
      </template>

      <template #cell-share_code="{ item }">
        <div class="d-flex align-items-center gap-2">
          <code class="fw-bold fs-6">{{ item.share_code }}</code>
          <b-button
            size="sm"
            variant="link"
            class="p-0 text-muted text-decoration-none small"
            title="Copy share code"
            @click="copyCode(String(item.share_code))"
          >
            Copy
          </b-button>
        </div>
        <div class="text-muted small" :title="formatExactDateTime(item.created_at)">
          Opened {{ formatRelativeTime(item.created_at) }}
        </div>
      </template>

      <template #cell-store_name="{ item }">
        <div class="fw-semibold d-flex align-items-center gap-1 flex-wrap">
          <span>{{ formatStoreName(item.store_name) }}</span>
          <b-badge v-if="item.is_kkooapp_store || formatStoreName(item.store_name) === 'KkooApp Store'" variant="primary" pill>
            Official
          </b-badge>
        </div>
        <div v-if="item.notes" class="text-muted small text-truncate" style="max-width: 240px;">
          {{ item.notes }}
        </div>
      </template>

      <template #cell-creator_name="{ item }">
        <div class="fw-semibold d-flex align-items-center gap-1">
          <router-link
            v-if="item.creator_user_id"
            :to="{ name: 'admin.users.detail', params: { id: String(item.creator_user_id) } }"
            class="text-decoration-none"
          >
            {{ item.creator_name || `User #${item.creator_user_id}` }}
          </router-link>
          <span v-else>{{ item.creator_name || '—' }}</span>
          <b-badge v-if="item.created_by_staff" variant="dark" pill>Staff</b-badge>
        </div>
        <div v-if="item.creator_phone" class="text-muted small">{{ item.creator_phone }}</div>
      </template>

      <template #cell-cart="{ item }">
        <div class="fw-semibold">{{ formatTzs(item.estimated_total) }}</div>
        <div class="text-muted small">
          {{ item.members_count || 0 }} member(s) · {{ item.items_count || 0 }} item(s)
        </div>
      </template>

      <template #cell-cutoff_at="{ item }">
        <div class="fw-semibold">
          {{ item.status === 'open' ? formatCountdown(Number(item.seconds_remaining)) : 'Closed' }}
        </div>
        <div class="text-muted small" :title="formatExactDateTime(item.cutoff_at)">
          {{ formatRelativeTime(item.cutoff_at) }}
        </div>
      </template>

      <template #cell-status="{ item }">
        <b-badge :variant="humanizeStatus(item.status).variant">
          {{ humanizeStatus(item.status).label }}
        </b-badge>
        <div v-if="item.order_id" class="small mt-1">
          <router-link :to="{ name: 'admin.orders.detail', params: { id: String(item.order_id) } }">
            Order #{{ item.order_id }}
          </router-link>
        </div>
      </template>

      <template #cell-actions="{ item }">
        <KkooRowActions
          :primary="{ label: 'Inspect', variant: 'outline-primary', onClick: () => inspectGroup(item as unknown as AdminGroupOrder) }"
          :items="[
            {
              label: 'Copy share code',
              icon: 'solar:copy-linear',
              onClick: () => copyCode(String(item.share_code)),
            },
            {
              label: 'View placed order',
              icon: 'solar:bag-check-linear',
              to: item.order_id ? { name: 'admin.orders.detail', params: { id: String(item.order_id) } } : undefined,
              hidden: !item.order_id,
            },
            { divider: true, hidden: item.status !== 'open' && item.status !== 'locked' },
            {
              label: 'Lock cart',
              icon: 'solar:lock-linear',
              hidden: item.status !== 'open',
              onClick: () => lockGroup(item as unknown as AdminGroupOrder),
            },
            {
              label: 'Cancel group order',
              icon: 'solar:close-circle-linear',
              danger: true,
              hidden: item.status !== 'open' && item.status !== 'locked',
              onClick: () => cancelGroup(item as unknown as AdminGroupOrder),
            },
          ]"
        />
      </template>
    </KkooAdminTable>

    <!-- Create Group Order Modal (defaults to KkooApp Store) -->
    <b-modal v-model="showCreate" title="New Group Order" hide-footer>
      <b-alert v-if="createError" variant="danger" show class="small py-2">{{ createError }}</b-alert>
      <p class="text-muted small">
        Leave the seller empty to automatically place this group cart under <strong>KkooApp Store</strong>.
      </p>
      <b-form-group label="Store / Seller (optional)" class="mb-3">
        <b-form-select v-model="createForm.seller_user_id" :options="sellerOptions" />
      </b-form-group>
      <b-form-group label="Ordering window" class="mb-3">
        <b-form-select
          v-model="createForm.cutoff_hours"
          :options="[
            { value: 1, text: '1 hour from now' },
            { value: 2, text: '2 hours from now' },
            { value: 4, text: '4 hours from now' },
            { value: 12, text: '12 hours from now' },
            { value: 24, text: '24 hours from now' },
          ]"
        />
      </b-form-group>
      <b-form-group label="Notes (optional)" class="mb-3">
        <b-form-textarea v-model="createForm.notes" rows="2" placeholder="e.g. Friday office lunch bundle" />
      </b-form-group>
      <div class="d-flex justify-content-end gap-2">
        <b-button variant="outline-secondary" :disabled="creating" @click="showCreate = false">Cancel</b-button>
        <b-button variant="primary" :disabled="creating" @click="submitCreate">
          {{ creating ? 'Creating…' : 'Create group order' }}
        </b-button>
      </div>
    </b-modal>

    <!-- Inspect Group Order Modal -->
    <b-modal v-model="showInspect" :title="inspectTitle" size="lg" hide-footer>
      <p v-if="inspectLoading" class="text-muted">Loading group cart details…</p>
      <b-alert v-else-if="inspectError" variant="danger" show>{{ inspectError }}</b-alert>
      <div v-else-if="inspectDetail">
        <div class="border rounded-3 p-3 mb-3 bg-light d-flex flex-wrap justify-content-between gap-2">
          <div>
            <div class="small text-muted">Store</div>
            <div class="fw-bold">{{ formatStoreName(inspectDetail.store_name || inspectDetail.group_order.store_name) }}</div>
            <div v-if="inspectDetail.group_order.notes" class="small text-muted mt-1">{{ inspectDetail.group_order.notes }}</div>
          </div>
          <div class="text-end">
            <b-badge :variant="humanizeStatus(inspectDetail.group_order.status).variant">
              {{ humanizeStatus(inspectDetail.group_order.status).label }}
            </b-badge>
            <div class="small text-muted mt-1">
              {{ formatCountdown(inspectDetail.seconds_remaining) }}
            </div>
          </div>
        </div>

        <h6 class="fw-bold mb-2">Members ({{ inspectDetail.members.length }})</h6>
        <ul v-if="inspectDetail.members.length" class="small mb-3">
          <li v-for="m in inspectDetail.members" :key="m.id">
            {{ m.guest_name || (m.user_id ? `User #${m.user_id}` : 'Guest') }}
            <b-badge v-if="m.is_creator" variant="light" class="text-dark border ms-1">Host</b-badge>
          </li>
        </ul>
        <p v-else class="small text-muted mb-3">No members have joined yet.</p>

        <h6 class="fw-bold mb-2">Cart items ({{ inspectDetail.items.length }})</h6>
        <div v-if="inspectDetail.items.length" class="table-responsive">
          <table class="table table-sm align-middle mb-0">
            <thead>
              <tr>
                <th>Product</th>
                <th>Qty</th>
                <th>Unit price</th>
                <th>Line total</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="it in inspectDetail.items" :key="it.id">
                <td>Product #{{ it.product_id }}</td>
                <td>{{ it.quantity }}</td>
                <td>{{ formatTzs(it.unit_price) }}</td>
                <td class="fw-semibold">{{ formatTzs(it.unit_price * it.quantity) }}</td>
                <td class="text-muted small">{{ it.notes || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="small text-muted mb-0">No items added to this shared cart yet.</p>
      </div>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import KkooAdminTable, { type AdminTableColumn, type StatusTab } from '@/components/admin/KkooAdminTable.vue'
import KkooRowActions from '@/components/admin/KkooRowActions.vue'
import { groupOrdersAdminApi, type AdminGroupOrder, type GroupOrderDetailResponse } from '@/api/groupOrders'
import { sellersAdminApi } from '@/api'
import { formatApiError } from '@/utils/formatApiError'
import {
  formatCountdown,
  formatExactDateTime,
  formatRelativeTime,
  formatStoreName,
  formatTzs,
  humanizeStatus,
} from '@/utils/humanFormat'
import { toastError, toastSuccess } from '@/utils/toast'

const items = ref<AdminGroupOrder[]>([])
const loading = ref(false)
const error = ref('')
const statusFilter = ref('')

const showCreate = ref(false)
const creating = ref(false)
const createError = ref('')
const createForm = reactive({
  seller_user_id: 0,
  cutoff_hours: 2,
  notes: '',
})
const sellerOptions = ref<Array<{ value: number; text: string }>>([
  { value: 0, text: 'KkooApp Store (Default / Official)' },
])

const showInspect = ref(false)
const inspectLoading = ref(false)
const inspectError = ref('')
const inspectDetail = ref<GroupOrderDetailResponse | null>(null)
const inspectTitle = computed(() =>
  inspectDetail.value ? `Group Order ${inspectDetail.value.group_order.share_code}` : 'Group Order details',
)

const columns: AdminTableColumn[] = [
  { key: 'share_code', label: 'Share code', sortable: true },
  { key: 'store_name', label: 'Store', sortable: true, exportValue: (r) => formatStoreName(r.store_name) },
  { key: 'creator_name', label: 'Created by', sortable: true },
  { key: 'cart', label: 'Cart summary', sortable: true, sortValue: (r) => Number(r.estimated_total ?? 0), exportValue: (r) => Number(r.estimated_total ?? 0) },
  { key: 'cutoff_at', label: 'Time window', sortable: true },
  { key: 'status', label: 'Status', sortable: true, exportValue: (r) => humanizeStatus(r.status).label },
  { key: 'actions', label: 'Actions', align: 'right' },
]

const statusTabs = computed<StatusTab[]>(() => {
  const counts = { open: 0, locked: 0, placed: 0, cancelled: 0 }
  for (const row of items.value) {
    const s = String(row.status ?? '').toLowerCase()
    if (s in counts) counts[s as keyof typeof counts]++
  }
  return [
    { value: '', label: 'All', count: items.value.length },
    { value: 'open', label: 'Open', count: counts.open },
    { value: 'locked', label: 'Locked', count: counts.locked },
    { value: 'placed', label: 'Order placed', count: counts.placed },
    { value: 'cancelled', label: 'Cancelled', count: counts.cancelled },
  ]
})

async function copyCode(code: string) {
  try {
    await navigator.clipboard.writeText(code)
    toastSuccess(`Copied share code ${code}`)
  } catch {
    toastError('Could not copy to clipboard')
  }
}

async function loadSellers() {
  try {
    const { data } = await sellersAdminApi.list({ page_size: 100 })
    const raw = Array.isArray(data) ? data : (data as { results?: Array<Record<string, unknown>> })?.results ?? []
    const opts: Array<{ value: number; text: string }> = [
      { value: 0, text: 'KkooApp Store (Default / Official)' },
    ]
    for (const s of raw) {
      const uid = Number(s.user_id ?? (s.user as { id?: number } | undefined)?.id ?? 0)
      const name = String(s.business_name ?? '').trim()
      if (uid > 0 && name && name.toLowerCase() !== 'kkoostore' && name.toLowerCase() !== 'admin') {
        opts.push({ value: uid, text: name })
      }
    }
    sellerOptions.value = opts
  } catch {
    // non-fatal; default KkooApp Store stays available
  }
}

function openCreateModal() {
  createError.value = ''
  createForm.seller_user_id = 0
  createForm.cutoff_hours = 2
  createForm.notes = ''
  showCreate.value = true
}

async function submitCreate() {
  creating.value = true
  createError.value = ''
  try {
    const { data } = await groupOrdersAdminApi.create({
      seller_user_id: createForm.seller_user_id || undefined,
      cutoff_hours: Number(createForm.cutoff_hours) || 2,
      notes: createForm.notes.trim() || undefined,
    })
    showCreate.value = false
    toastSuccess(`Created group order ${data.share_code} under ${formatStoreName(data.store_name)}`)
    await load()
  } catch (e: unknown) {
    createError.value = formatApiError(e, 'Could not create group order')
  } finally {
    creating.value = false
  }
}

async function inspectGroup(row: AdminGroupOrder) {
  showInspect.value = true
  inspectLoading.value = true
  inspectError.value = ''
  inspectDetail.value = null
  try {
    const { data } = await groupOrdersAdminApi.detail(row.share_code)
    inspectDetail.value = data
  } catch (e: unknown) {
    inspectError.value = formatApiError(e, 'Failed to load group order details')
  } finally {
    inspectLoading.value = false
  }
}

async function lockGroup(row: AdminGroupOrder) {
  try {
    await groupOrdersAdminApi.lock(row.share_code)
    toastSuccess(`Locked ${row.share_code}`)
    await load()
  } catch (e: unknown) {
    toastError(formatApiError(e, 'Failed to lock group order'))
  }
}

async function cancelGroup(row: AdminGroupOrder) {
  try {
    await groupOrdersAdminApi.cancel(row.share_code)
    toastSuccess(`Cancelled ${row.share_code}`)
    await load()
  } catch (e: unknown) {
    toastError(formatApiError(e, 'Failed to cancel group order'))
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await groupOrdersAdminApi.list()
    items.value = data?.results ?? []
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to load group orders')
    items.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void load()
  void loadSellers()
})
</script>
