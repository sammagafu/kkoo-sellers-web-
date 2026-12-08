<template>
  <VerticalLayout>
    <KkooAdminTable
      title="Orders"
      subtitle="Monitor live orders, advance fulfillment steps, or issue refunds with clear customer and payment context."
      :items="items"
      :columns="columns"
      :loading="loading"
      :error="error"
      :status-tabs="statusTabs"
      v-model:status-value="statusFilter"
      :search-keys="['order_number', 'id', 'delivery_zone', 'delivery_location_text', 'payment_method', 'status']"
      search-placeholder="Search order #, zone, address, status…"
      default-sort-key="created_at"
      default-sort-dir="desc"
      export-filename="orders-export.csv"
      empty-title="No orders match this filter"
      empty-message="Try switching status tabs or clearing your search."
      @refresh="load"
      @clear-error="error = ''"
    >
      <template #cell-order_number="{ item }">
        <div class="fw-bold">
          <router-link
            :to="{ name: 'admin.orders.detail', params: { id: String(item.id) } }"
            class="text-decoration-none"
          >
            {{ item.order_number || `Order #${item.id}` }}
          </router-link>
        </div>
        <div class="text-muted small d-flex flex-wrap align-items-center gap-1">
          <span :title="formatExactDateTime(item.created_at)">{{ formatRelativeTime(item.created_at) }}</span>
          <span v-if="item.order_channel">· {{ humanizeStatus(item.order_channel).label }}</span>
          <b-badge v-if="item.is_test_order" variant="light" class="text-muted border">Test</b-badge>
        </div>
      </template>

      <template #cell-delivery="{ item }">
        <div class="fw-semibold">{{ item.delivery_zone || 'Standard delivery' }}</div>
        <div class="text-muted small text-truncate" style="max-width: 240px;">
          {{ item.delivery_location_text || (item.fulfillment_type ? humanizeStatus(item.fulfillment_type).label : '—') }}
        </div>
      </template>

      <template #cell-total="{ item }">
        <div class="fw-bold">{{ formatOrderTotal(item) }}</div>
        <div class="text-muted small d-flex align-items-center gap-1 flex-wrap">
          <span>{{ formatPaymentMethod(item.payment_method) }}</span>
          <b-badge v-if="item.payment_status" :variant="humanizeStatus(item.payment_status).variant" pill>
            {{ humanizeStatus(item.payment_status).label }}
          </b-badge>
        </div>
      </template>

      <template #cell-status="{ item }">
        <b-badge :variant="humanizeStatus(item.status).variant">
          {{ humanizeStatus(item.status).label }}
        </b-badge>
      </template>

      <template #cell-actions="{ item }">
        <KkooRowActions
          :primary="primaryActionFor(item)"
          :items="[
            {
              label: 'View order details',
              icon: 'solar:eye-linear',
              to: { name: 'admin.orders.detail', params: { id: String(item.id) } },
            },
            {
              label: 'Change status…',
              icon: 'solar:pen-linear',
              onClick: () => openStatusModal(item),
            },
            { divider: true, hidden: String(item.status).toLowerCase() === 'refunded' },
            {
              label: 'Refund order',
              icon: 'solar:restart-linear',
              danger: true,
              hidden: String(item.status).toLowerCase() === 'refunded',
              onClick: () => openRefundModal(item),
            },
          ]"
        />
      </template>
    </KkooAdminTable>

    <b-modal v-model="showStatusModal" title="Update order status" ok-title="Save status" @ok="submitStatus">
      <p v-if="selectedOrder" class="small text-muted mb-2">
        Order <strong>{{ selectedOrder.order_number || `#${selectedOrder.id}` }}</strong>
      </p>
      <b-form-group label="New status">
        <b-form-select v-model="selectedStatus" :options="editableStatusOptions" />
      </b-form-group>
    </b-modal>

    <b-modal v-model="showRefundModal" title="Refund order" ok-variant="danger" ok-title="Confirm refund" @ok="submitRefund">
      <p class="mb-0">
        Issue a refund for order <strong>{{ selectedOrder?.order_number ?? `#${selectedOrder?.id}` }}</strong>
        ({{ selectedOrder ? formatOrderTotal(selectedOrder) : '' }})? This action cannot be undone.
      </p>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import KkooAdminTable, { type AdminTableColumn, type StatusTab } from '@/components/admin/KkooAdminTable.vue'
import KkooRowActions, { type RowActionItem } from '@/components/admin/KkooRowActions.vue'
import { ordersAdminApi } from '@/api'
import { formatApiError } from '@/utils/formatApiError'
import {
  formatExactDateTime,
  formatPaymentMethod,
  formatRelativeTime,
  formatTzs,
  humanizeStatus,
} from '@/utils/humanFormat'
import { toastError, toastSuccess } from '@/utils/toast'

const items = ref<Record<string, unknown>[]>([])
const loading = ref(false)
const error = ref('')
const statusFilter = ref('')

const showStatusModal = ref(false)
const showRefundModal = ref(false)
const selectedOrder = ref<Record<string, unknown> | null>(null)
const selectedStatus = ref('')

const editableStatusOptions = [
  { value: 'pending', text: 'Pending' },
  { value: 'confirmed', text: 'Confirmed' },
  { value: 'processing', text: 'Preparing' },
  { value: 'shipped', text: 'Out for delivery' },
  { value: 'delivered', text: 'Delivered' },
  { value: 'completed', text: 'Completed' },
  { value: 'cancelled', text: 'Cancelled' },
  { value: 'refunded', text: 'Refunded' },
]

const columns: AdminTableColumn[] = [
  {
    key: 'order_number',
    label: 'Order',
    sortable: true,
    sortValue: (r) => String(r.created_at ?? ''),
    exportValue: (r) => String(r.order_number || `#${r.id}`),
  },
  {
    key: 'delivery',
    label: 'Zone & destination',
    sortable: true,
    sortValue: (r) => String(r.delivery_zone ?? ''),
    exportValue: (r) => [r.delivery_zone, r.delivery_location_text].filter(Boolean).join(' — '),
  },
  {
    key: 'total',
    label: 'Amount & payment',
    sortable: true,
    sortValue: (r) => Number(r.final_total ?? r.total_amount ?? r.total ?? 0),
    exportValue: (r) => Number(r.final_total ?? r.total_amount ?? r.total ?? 0),
  },
  {
    key: 'status',
    label: 'Status',
    sortable: true,
    exportValue: (r) => humanizeStatus(r.status).label,
  },
  { key: 'actions', label: 'Actions', align: 'right' },
]

const statusTabs = computed<StatusTab[]>(() => {
  const counts: Record<string, number> = {}
  for (const row of items.value) {
    const s = String(row.status ?? '').toLowerCase()
    counts[s] = (counts[s] ?? 0) + 1
  }
  return [
    { value: '', label: 'All', count: items.value.length },
    { value: 'pending', label: 'Pending', count: counts.pending ?? 0 },
    { value: 'confirmed', label: 'Confirmed', count: counts.confirmed ?? 0 },
    { value: 'processing', label: 'Preparing', count: counts.processing ?? 0 },
    { value: 'shipped', label: 'Out for delivery', count: counts.shipped ?? 0 },
    { value: 'delivered', label: 'Delivered', count: counts.delivered ?? 0 },
    { value: 'completed', label: 'Completed', count: counts.completed ?? 0 },
    { value: 'cancelled', label: 'Cancelled', count: counts.cancelled ?? 0 },
  ]
})

function nextOrderStatus(raw: unknown): string {
  const s = String(raw ?? '').toLowerCase()
  if (s === 'pending') return 'confirmed'
  if (s === 'confirmed') return 'processing'
  if (s === 'processing') return 'shipped'
  if (s === 'shipped') return 'delivered'
  if (s === 'delivered') return 'completed'
  return ''
}

function nextOrderLabel(raw: unknown): string {
  const next = nextOrderStatus(raw)
  const labels: Record<string, string> = {
    confirmed: 'Confirm',
    processing: 'Prepare',
    shipped: 'Dispatch',
    delivered: 'Mark delivered',
    completed: 'Complete',
  }
  return labels[next] || ''
}

function primaryActionFor(item: Record<string, unknown>): RowActionItem {
  const label = nextOrderLabel(item.status)
  if (label) {
    return {
      label,
      variant: 'success',
      onClick: () => quickAdvanceOrder(item),
    }
  }
  return {
    label: 'View',
    variant: 'outline-primary',
    to: { name: 'admin.orders.detail', params: { id: String(item.id) } },
  }
}

function formatOrderTotal(item: Record<string, unknown>): string {
  const raw = item.final_total ?? item.total_amount ?? item.total ?? item.grand_total
  return formatTzs(raw)
}

function normalizeList(data: unknown): Record<string, unknown>[] {
  const arr = Array.isArray(data)
    ? data
    : (((data as { results?: unknown[]; data?: unknown[] })?.results ??
        (data as { results?: unknown[]; data?: unknown[] })?.data ??
        []) as Record<string, unknown>[])
  return arr.filter((row) => {
    const num = String(row.order_number ?? '').trim()
    const created = String(row.created_at ?? '')
    if (!num && (!created || created.startsWith('0001-01-01'))) return false
    return true
  })
}

async function quickAdvanceOrder(item: Record<string, unknown>) {
  const next = nextOrderStatus(item.status)
  if (!next || !item.id) return
  try {
    await ordersAdminApi.updateStatus(Number(item.id), next)
    item.status = next
    toastSuccess(`Order updated to ${humanizeStatus(next).label}`)
  } catch (e: unknown) {
    toastError(formatApiError(e, 'Could not advance order status'))
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await ordersAdminApi.list({ page_size: 200 })
    items.value = normalizeList(data)
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to load orders')
  } finally {
    loading.value = false
  }
}

function openStatusModal(order: Record<string, unknown>) {
  selectedOrder.value = order
  selectedStatus.value = String(order.status ?? '')
  showStatusModal.value = true
}

function openRefundModal(order: Record<string, unknown>) {
  selectedOrder.value = order
  showRefundModal.value = true
}

async function submitStatus() {
  const order = selectedOrder.value
  if (!order?.id || !selectedStatus.value) return
  try {
    await ordersAdminApi.updateStatus(Number(order.id), selectedStatus.value)
    toastSuccess('Order status updated')
    await load()
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to update status')
  }
  showStatusModal.value = false
}

async function submitRefund() {
  const order = selectedOrder.value
  if (!order?.id) return
  try {
    await ordersAdminApi.refund(Number(order.id))
    toastSuccess('Order refunded')
    await load()
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to refund')
  }
  showRefundModal.value = false
}

onMounted(load)
</script>
