<template>
  <VerticalLayout>
    <KkooAdminTable
      title="Disputes"
      subtitle="Review buyer order issues and rider payment claims with full complaint text, delivery proof, ratings, and evidence before recording a resolution."
      :items="filteredByType"
      :columns="columns"
      :loading="loading"
      :error="error"
      :status-tabs="statusTabs"
      v-model:status-value="statusFilter"
      :search-keys="['id', 'order_id', 'assignment_id', 'reason', 'description', 'order.order_number', 'filed_by.name', 'filed_by.phone_number', 'assignment.rider_name']"
      search-placeholder="Search dispute #, order #, reason, filer…"
      default-sort-key="created_at"
      default-sort-dir="desc"
      export-filename="disputes.csv"
      empty-title="No disputes found"
      empty-message="No disputes match your current filter."
      @refresh="load"
      @clear-error="error = ''"
    >
      <template #filters>
        <b-form-select v-model="subjectType" :options="subjectTypeOptions" size="sm" class="w-auto" />
      </template>

      <template #cell-id="{ item }">
        <div class="fw-bold">#{{ item.id }}</div>
        <div class="text-muted small" :title="formatExactDateTime(item.created_at)">
          {{ formatRelativeTime(item.created_at) }}
        </div>
      </template>

      <template #cell-subject_type="{ item }">
        <b-badge :variant="item.subject_type === 'rider_payment' ? 'info' : 'secondary'">
          {{ item.subject_type === 'rider_payment' ? 'Rider payment' : 'Order dispute' }}
        </b-badge>
        <div v-if="(item.order as any)?.is_test_order" class="mt-1">
          <b-badge variant="light" class="text-muted border">Test order</b-badge>
        </div>
      </template>

      <template #cell-issue="{ item }">
        <div class="fw-semibold text-break">{{ item.reason || 'No reason provided' }}</div>
        <div class="text-muted small dispute-desc-preview">
          {{ item.description || 'No description provided.' }}
        </div>
        <div class="d-flex flex-wrap gap-1 mt-1">
          <b-badge v-if="(item.evidence as any)?.length" variant="light" class="text-dark border">
            {{ (item.evidence as any).length }} evidence file(s)
          </b-badge>
          <b-badge v-if="(item.assignment as any)?.proof_photo_url" variant="light" class="text-dark border">
            Delivery proof
          </b-badge>
        </div>
      </template>

      <template #cell-filed_by="{ item }">
        <template v-if="(item.filed_by as any)">
          <router-link
            :to="{ name: 'admin.users.detail', params: { id: String((item.filed_by as any).id) } }"
            class="fw-semibold text-decoration-none"
          >
            {{ (item.filed_by as any).name }}
          </router-link>
          <div class="text-muted small">{{ (item.filed_by as any).phone_number || (item.filed_by as any).email || '' }}</div>
        </template>
        <span v-else-if="item.user_id" class="text-muted">User #{{ item.user_id }}</span>
        <span v-else class="text-muted">—</span>
      </template>

      <template #cell-reference="{ item }">
        <template v-if="item.subject_type === 'rider_payment'">
          <div class="fw-semibold">
            <span v-if="item.assignment_id">Assignment #{{ item.assignment_id }}</span>
            <span v-else>Rider claim</span>
          </div>
          <div v-if="(item.assignment as any)?.rider_name" class="text-muted small">
            Rider: {{ (item.assignment as any).rider_name }}
          </div>
          <div v-if="(item.assignment as any)?.rider_earning" class="text-muted small">
            Earning: {{ formatMoney((item.assignment as any).rider_earning) }}
          </div>
        </template>
        <template v-else>
          <div v-if="item.order_id">
            <router-link
              :to="{ name: 'admin.orders.detail', params: { id: String(item.order_id) } }"
              class="fw-semibold text-decoration-none"
            >
              {{ (item.order as any)?.order_number || `Order #${item.order_id}` }}
            </router-link>
          </div>
          <div v-if="(item.order as any)?.total_amount != null" class="text-muted small">
            {{ formatMoney((item.order as any).total_amount) }}
            <span v-if="(item.order as any).payment_status"> · {{ humanizeStatus((item.order as any).payment_status).label }}</span>
          </div>
          <div v-if="(item.assignment as any)?.rider_name" class="text-muted small">
            Rider: {{ (item.assignment as any).rider_name }}
          </div>
        </template>
        <div v-if="(item.assignment as any)?.buyer_rating || (item.assignment as any)?.rider_rating" class="small mt-1">
          <span v-if="(item.assignment as any)?.buyer_rating" class="text-warning me-2" title="Buyer rated rider">
            Buyer ★{{ (item.assignment as any).buyer_rating }}
          </span>
          <span v-if="(item.assignment as any)?.rider_rating" class="text-info" title="Rider rated buyer">
            Rider ★{{ (item.assignment as any).rider_rating }}
          </span>
        </div>
      </template>

      <template #cell-status="{ item }">
        <b-badge :variant="isResolved(item as unknown as AdminDispute) ? 'success' : 'warning'">
          {{ isResolved(item as unknown as AdminDispute) ? 'Resolved' : 'Open' }}
        </b-badge>
        <div v-if="resolutionLabel(item as unknown as AdminDispute)" class="small text-muted mt-1">
          {{ resolutionLabel(item as unknown as AdminDispute) }}
        </div>
      </template>

      <template #cell-actions="{ item }">
        <KkooRowActions
          :primary="{
            label: isResolved(item as unknown as AdminDispute) ? 'View details' : 'Review & resolve',
            variant: isResolved(item as unknown as AdminDispute) ? 'outline-secondary' : 'primary',
            onClick: () => openInspect(item as unknown as AdminDispute),
          }"
          :items="[
            {
              label: 'Open linked order',
              icon: 'solar:bag-check-linear',
              to: item.order_id ? { name: 'admin.orders.detail', params: { id: String(item.order_id) } } : undefined,
              hidden: !item.order_id,
            },
            {
              label: 'Open filer profile',
              icon: 'solar:user-linear',
              to: (item.filed_by as any)?.id ? { name: 'admin.users.detail', params: { id: String((item.filed_by as any).id) } } : undefined,
              hidden: !(item.filed_by as any)?.id,
            },
          ]"
        />
      </template>
    </KkooAdminTable>

    <!-- Full Inspection & Resolution Modal -->
      <b-modal
        v-model="showModal"
        :title="modalTitle"
        size="lg"
        hide-footer
        @hidden="onModalHidden"
      >
        <div v-if="selected" class="dispute-modal">
          <!-- 1. The Issue -->
          <div class="border rounded-3 p-3 mb-3 bg-light">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <div class="d-flex align-items-center gap-2">
                <b-badge :variant="selected.subject_type === 'rider_payment' ? 'info' : 'secondary'">
                  {{ selected.subject_type === 'rider_payment' ? 'Rider payment dispute' : 'Order dispute' }}
                </b-badge>
                <b-badge :variant="isResolved(selected) ? 'success' : 'warning'">
                  {{ isResolved(selected) ? 'Resolved' : 'Open' }}
                </b-badge>
                <b-badge v-if="selected.order?.is_test_order" variant="secondary">QA / Test order</b-badge>
              </div>
              <span class="text-muted small">Opened {{ formatDate(selected.created_at) }}</span>
            </div>

            <div class="mb-2">
              <div class="text-uppercase text-muted fw-semibold" style="font-size: 0.72rem;">Reported issue</div>
              <h5 class="mb-1 fw-bold">{{ selected.reason || 'No reason provided' }}</h5>
              <p class="mb-0 text-body" style="white-space: pre-wrap;">
                {{ selected.description || 'No description text was submitted with this dispute.' }}
              </p>
            </div>

            <div class="small text-muted pt-2 border-top d-flex flex-wrap gap-3">
              <span v-if="selected.filed_by">
                <strong>Filed by:</strong>
                <router-link :to="{ name: 'admin.users.detail', params: { id: String(selected.filed_by.id) } }">
                  {{ selected.filed_by.name }}
                </router-link>
                <span v-if="selected.filed_by.phone_number"> ({{ selected.filed_by.phone_number }})</span>
              </span>
              <span v-else-if="selected.user_id"><strong>Filed by:</strong> User #{{ selected.user_id }}</span>
            </div>
          </div>

          <!-- 2. Order & Delivery Context -->
          <div class="row g-3 mb-3">
            <div v-if="selected.order || selected.order_id" class="col-md-6">
              <div class="border rounded-3 p-3 h-100">
                <div class="d-flex align-items-center justify-content-between mb-2">
                  <h6 class="mb-0 fw-bold">Order details</h6>
                  <router-link
                    v-if="selected.order_id"
                    :to="{ name: 'admin.orders.detail', params: { id: String(selected.order_id) } }"
                    class="small text-decoration-none"
                  >
                    Open order →
                  </router-link>
                </div>
                <dl class="row small mb-0">
                  <dt class="col-5 text-muted">Order #</dt>
                  <dd class="col-7 mb-1 fw-semibold">{{ selected.order?.order_number || `#${selected.order_id}` }}</dd>
                  <dt class="col-5 text-muted">Order status</dt>
                  <dd class="col-7 mb-1">{{ selected.order?.status || '—' }}</dd>
                  <dt class="col-5 text-muted">Total</dt>
                  <dd class="col-7 mb-1 fw-semibold">{{ formatMoney(selected.order?.total_amount) }}</dd>
                  <dt class="col-5 text-muted">Payment</dt>
                  <dd class="col-7 mb-1">
                    {{ selected.order?.payment_method || '—' }}
                    <span v-if="selected.order?.payment_status"> ({{ selected.order.payment_status }})</span>
                  </dd>
                  <dt v-if="selected.order?.delivery_location_text" class="col-5 text-muted">Address</dt>
                  <dd v-if="selected.order?.delivery_location_text" class="col-7 mb-1">
                    {{ selected.order.delivery_location_text }}
                  </dd>
                  <dt v-if="selected.order?.items_summary?.length" class="col-5 text-muted">Items</dt>
                  <dd v-if="selected.order?.items_summary?.length" class="col-7 mb-0">
                    {{ selected.order.items_summary.join(', ') }}
                  </dd>
                </dl>
              </div>
            </div>

            <div v-if="selected.assignment || selected.assignment_id" class="col-md-6">
              <div class="border rounded-3 p-3 h-100">
                <h6 class="mb-2 fw-bold">Delivery & rider</h6>
                <dl class="row small mb-2">
                  <dt class="col-5 text-muted">Assignment</dt>
                  <dd class="col-7 mb-1 fw-semibold">#{{ selected.assignment?.id || selected.assignment_id }}</dd>
                  <dt class="col-5 text-muted">Delivery status</dt>
                  <dd class="col-7 mb-1">{{ selected.assignment?.status || '—' }}</dd>
                  <dt class="col-5 text-muted">Rider</dt>
                  <dd class="col-7 mb-1">
                    {{ selected.assignment?.rider_name || 'Unassigned' }}
                    <span v-if="selected.assignment?.rider_phone" class="text-muted">
                      ({{ selected.assignment.rider_phone }})
                    </span>
                  </dd>
                  <dt v-if="selected.assignment?.rider_earning" class="col-5 text-muted">Rider earning</dt>
                  <dd v-if="selected.assignment?.rider_earning" class="col-7 mb-1 fw-semibold">
                    {{ formatMoney(selected.assignment.rider_earning) }}
                  </dd>
                  <dt v-if="selected.assignment?.delivered_to_name" class="col-5 text-muted">Handed to</dt>
                  <dd v-if="selected.assignment?.delivered_to_name" class="col-7 mb-1">
                    {{ selected.assignment.delivered_to_name }}
                  </dd>
                  <dt v-if="selected.assignment?.proof_note" class="col-5 text-muted">Proof note</dt>
                  <dd v-if="selected.assignment?.proof_note" class="col-7 mb-0">
                    {{ selected.assignment.proof_note }}
                  </dd>
                </dl>
                <div v-if="selected.assignment?.proof_photo_url" class="mt-2">
                  <a :href="assetUrl(selected.assignment.proof_photo_url)" target="_blank" rel="noopener">
                    <img
                      :src="assetUrl(selected.assignment.proof_photo_url)"
                      alt="Proof of delivery"
                      class="img-thumbnail"
                      style="max-height: 110px;"
                    />
                  </a>
                </div>
              </div>
            </div>
          </div>

          <!-- 3. Post-Completion Ratings -->
          <div
            v-if="selected.assignment && (selected.assignment.buyer_rating || selected.assignment.rider_rating)"
            class="border rounded-3 p-3 mb-3"
          >
            <h6 class="mb-2 fw-bold">Post-delivery ratings</h6>
            <div class="row g-2 small">
              <div class="col-md-6">
                <div class="text-muted">Buyer rated rider:</div>
                <div v-if="selected.assignment.buyer_rating">
                  <strong class="text-warning">{{ '★'.repeat(selected.assignment.buyer_rating) }}</strong>
                  ({{ selected.assignment.buyer_rating }}/5)
                  <div v-if="selected.assignment.buyer_review" class="text-muted">
                    "{{ selected.assignment.buyer_review }}"
                  </div>
                </div>
                <div v-else class="text-muted">Not rated yet</div>
              </div>
              <div class="col-md-6">
                <div class="text-muted">Rider rated buyer:</div>
                <div v-if="selected.assignment.rider_rating">
                  <strong class="text-info">{{ '★'.repeat(selected.assignment.rider_rating) }}</strong>
                  ({{ selected.assignment.rider_rating }}/5)
                  <div v-if="selected.assignment.rider_review" class="text-muted">
                    "{{ selected.assignment.rider_review }}"
                  </div>
                </div>
                <div v-else class="text-muted">Not rated yet</div>
              </div>
            </div>
          </div>

          <!-- 4. Uploaded Evidence -->
          <div v-if="selected.evidence?.length" class="border rounded-3 p-3 mb-3">
            <h6 class="mb-2 fw-bold">Submitted evidence ({{ selected.evidence.length }})</h6>
            <div class="d-flex flex-wrap gap-2">
              <a
                v-for="ev in selected.evidence"
                :key="ev.id"
                :href="assetUrl(ev.file_url)"
                target="_blank"
                rel="noopener"
                class="border rounded p-2 text-decoration-none text-body d-flex flex-column gap-1"
                style="max-width: 180px;"
              >
                <img
                  v-if="isImageUrl(ev.file_url)"
                  :src="assetUrl(ev.file_url)"
                  alt="Evidence"
                  class="rounded"
                  style="height: 84px; width: 100%; object-fit: cover;"
                />
                <span v-else class="small fw-semibold text-primary">Open attachment ↗</span>
                <span v-if="ev.description" class="small text-muted text-truncate">{{ ev.description }}</span>
              </a>
            </div>
          </div>

          <!-- 5. Resolution Form (Open) OR Recorded Decision (Resolved) -->
          <div v-if="isResolved(selected)" class="border border-success-subtle bg-success-subtle rounded-3 p-3">
            <h6 class="mb-1 fw-bold text-success-emphasis">
              Resolution: {{ resolutionLabel(selected) || 'Resolved' }}
            </h6>
            <p class="small mb-1" v-if="selected.admin_notes">
              <strong>Admin notes:</strong> {{ selected.admin_notes }}
            </p>
            <p class="small text-muted mb-0">
              Resolved {{ formatDate(selected.resolved_at) }}
              <span v-if="selected.resolved_by"> by {{ selected.resolved_by.name }}</span>
            </p>
          </div>

          <div v-else class="border rounded-3 p-3">
            <h6 class="mb-2 fw-bold">Choose resolution outcome</h6>
            <p class="text-muted small mb-3">
              Select the decision that matches your review of the complaint and proof above.
            </p>

            <b-alert v-if="modalError" variant="danger" show class="py-2 small">{{ modalError }}</b-alert>

            <div class="d-flex flex-column gap-2 mb-3">
              <label
                v-for="opt in activeResolutionChoices"
                :key="opt.value"
                class="border rounded-3 p-2 px-3 d-flex align-items-start gap-2 dispute-choice"
                :class="{ 'dispute-choice--selected': resolution === opt.value }"
              >
                <input
                  v-model="resolution"
                  type="radio"
                  :value="opt.value"
                  class="form-check-input mt-1"
                />
                <div>
                  <div class="fw-semibold">{{ opt.label }}</div>
                  <div class="text-muted small">{{ opt.help }}</div>
                </div>
              </label>
            </div>

            <b-form-group label="Resolution notes (explains why this decision was made)" class="mb-3">
              <b-form-textarea
                v-model="adminNotes"
                rows="3"
                placeholder="e.g. Verified proof photo showed damaged packaging; approved buyer refund."
              />
            </b-form-group>

            <div class="d-flex justify-content-end gap-2">
              <b-button variant="outline-secondary" :disabled="submitting" @click="showModal = false">
                Cancel
              </b-button>
              <b-button variant="primary" :disabled="submitting" @click="submitResolve">
                {{ submitting ? 'Saving resolution…' : 'Confirm resolution' }}
              </b-button>
            </div>
          </div>
        </div>
      </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import KkooAdminTable, { type AdminTableColumn, type StatusTab } from '@/components/admin/KkooAdminTable.vue'
import KkooRowActions from '@/components/admin/KkooRowActions.vue'
import { ref, computed, onMounted } from 'vue'
import { disputesAdminApi, type AdminDispute } from '@/api/disputes'
import { formatApiError } from '@/utils/formatApiError'
import { resolveAssetUrl } from '@/utils/assetUrl'
import { formatExactDateTime, formatRelativeTime, humanizeStatus } from '@/utils/humanFormat'

const loading = ref(false)
const submitting = ref(false)
const error = ref('')
const modalError = ref('')
const items = ref<AdminDispute[]>([])
const showModal = ref(false)
const selected = ref<AdminDispute | null>(null)
const resolution = ref('refund')
const adminNotes = ref('')

const subjectType = ref<'order' | 'rider_payment' | ''>('')
const subjectTypeOptions = [
  { value: '', text: 'All types' },
  { value: 'order', text: 'Order disputes' },
  { value: 'rider_payment', text: 'Rider payment disputes' },
]
const statusFilter = ref('')

const columns: AdminTableColumn[] = [
  { key: 'id', label: 'Dispute', sortable: true, sortValue: (r) => String(r.created_at ?? '') },
  { key: 'subject_type', label: 'Type', sortable: true },
  { key: 'issue', label: 'Issue & description', exportValue: (r) => `${r.reason || ''} — ${r.description || ''}` },
  { key: 'filed_by', label: 'Filed by', exportValue: (r) => (r.filed_by as { name?: string } | null)?.name || '' },
  { key: 'reference', label: 'Order / Delivery' },
  { key: 'status', label: 'Status & outcome', sortable: true },
  { key: 'actions', label: 'Actions', align: 'right' },
]

const filteredByType = computed(() => {
  const list = subjectType.value
    ? items.value.filter((d) => d.subject_type === subjectType.value)
    : items.value
  return list as unknown as Record<string, unknown>[]
})

const statusTabs = computed<StatusTab[]>(() => [
  { value: '', label: 'All', count: filteredByType.value.length },
  { value: 'open', label: 'Open', count: filteredByType.value.filter((d) => !isResolved(d as unknown as AdminDispute)).length },
  { value: 'resolved', label: 'Resolved', count: filteredByType.value.filter((d) => isResolved(d as unknown as AdminDispute)).length },
])

const orderResolutionChoices = [
  {
    value: 'refund',
    label: 'Refund buyer',
    help: 'Side with the buyer — mark the order dispute for full buyer refund.',
  },
  {
    value: 'partial_refund',
    label: 'Partial refund',
    help: 'Issue a partial refund/adjustment and close the dispute.',
  },
  {
    value: 'complete',
    label: 'Complete in seller’s favor',
    help: 'Delivery was valid — keep the order completed and release to seller.',
  },
  {
    value: 'reject',
    label: 'Reject dispute',
    help: 'Invalid claim or insufficient evidence — close without refund.',
  },
]

const riderResolutionChoices = [
  {
    value: 'pay_rider',
    label: 'Approve rider payout adjustment',
    help: 'Side with the rider — approve missing or underpaid delivery compensation.',
  },
  {
    value: 'complete',
    label: 'Confirm existing payout',
    help: 'Delivery earning was calculated and credited accurately — no extra payout needed.',
  },
  {
    value: 'reject',
    label: 'Reject claim',
    help: 'Invalid payment dispute — close with no adjustment.',
  },
]

const activeResolutionChoices = computed(() =>
  selected.value?.subject_type === 'rider_payment' ? riderResolutionChoices : orderResolutionChoices,
)

const modalTitle = computed(() => {
  if (!selected.value) return 'Dispute details'
  return isResolved(selected.value)
    ? `Dispute #${selected.value.id} — Resolved`
    : `Review & resolve Dispute #${selected.value.id}`
})

function isResolved(d: AdminDispute): boolean {
  const s = String(d.status ?? '').toLowerCase()
  return s !== '' && s !== 'open' && s !== 'pending' && s !== 'under_review'
}

function resolutionLabel(d: AdminDispute): string {
  const r = String(d.resolution ?? (isResolved(d) ? d.raw_status ?? d.status : '')).toLowerCase()
  const map: Record<string, string> = {
    refund: 'Refund buyer',
    partial_refund: 'Partial refund',
    complete: d.subject_type === 'rider_payment' ? 'Existing payout confirmed' : 'Completed in seller’s favor',
    completed: 'Completed',
    pay_rider: 'Rider payout approved',
    reject: 'Dispute rejected',
    rejected: 'Dispute rejected',
    resolved: 'Resolved',
  }
  return map[r] || (r ? r : '')
}

function formatMoney(v?: number | null): string {
  if (v == null || Number.isNaN(Number(v))) return '—'
  return new Intl.NumberFormat('en-TZ', {
    style: 'currency',
    currency: 'TZS',
    maximumFractionDigits: 0,
  }).format(Number(v))
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—'
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return String(iso)
  return dt.toLocaleString()
}

function assetUrl(path?: string): string {
  if (!path) return ''
  return resolveAssetUrl(path) || path
}

function isImageUrl(url?: string): boolean {
  if (!url) return false
  return /\.(png|jpe?g|webp|gif|bmp)(\?|$)/i.test(url)
}

function openInspect(item: AdminDispute) {
  selected.value = item
  modalError.value = ''
  resolution.value = item.subject_type === 'rider_payment' ? 'pay_rider' : 'refund'
  adminNotes.value = item.admin_notes || ''
  showModal.value = true
}

function onModalHidden() {
  selected.value = null
  modalError.value = ''
}

async function submitResolve() {
  if (!selected.value) return
  submitting.value = true
  modalError.value = ''
  try {
    await disputesAdminApi.resolve(selected.value.id, {
      resolution: resolution.value,
      admin_notes: adminNotes.value.trim() || undefined,
    })
    showModal.value = false
    selected.value = null
    await load()
  } catch (e: unknown) {
    modalError.value = formatApiError(e, 'Failed to resolve dispute')
  } finally {
    submitting.value = false
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await disputesAdminApi.list({ page_size: 200 })
    items.value = Array.isArray(data) ? (data as unknown as AdminDispute[]) : data?.results ?? []
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to load disputes')
    items.value = []
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.dispute-desc-preview {
  max-width: 340px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.dispute-choice {
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.dispute-choice--selected {
  border-color: var(--bs-primary) !important;
  background-color: rgba(var(--bs-primary-rgb), 0.06);
}
</style>
