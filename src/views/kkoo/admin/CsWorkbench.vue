<template>
  <VerticalLayout>
    <!-- Customer Care Live Workload Dashboard -->
    <div class="kkoo-toolbar-bar mb-3 cs-workbench-toolbar">
      <div>
        <h4 class="mb-0 fw-bold">Customer Care Dashboard</h4>
        <p class="text-muted small mb-0">Live queue of customer cases, order lookups, disputes, returns, and support chats.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <router-link :to="{ name: 'admin.cs.inbox' }" class="btn btn-sm btn-outline-primary">
          Support Inbox <span v-if="csSummary" class="badge text-bg-primary ms-1">{{ csSummary.active_chats }}</span>
        </router-link>
        <router-link :to="{ name: 'admin.orders' }" class="btn btn-sm btn-outline-secondary">Orders</router-link>
        <router-link :to="{ name: 'admin.returns' }" class="btn btn-sm btn-outline-secondary">
          Returns <span v-if="csSummary?.pending_returns" class="badge text-bg-warning ms-1">{{ csSummary.pending_returns }}</span>
        </router-link>
        <router-link :to="{ name: 'admin.disputes' }" class="btn btn-sm btn-outline-secondary">
          Disputes <span v-if="csSummary?.open_disputes" class="badge text-bg-danger ms-1">{{ csSummary.open_disputes }}</span>
        </router-link>
        <router-link :to="{ name: 'admin.follow-ups' }" class="btn btn-sm btn-outline-secondary">Follow-ups</router-link>
      </div>
    </div>

    <b-row v-if="csSummary" class="g-3 mb-4">
      <b-col cols="6" md="4" lg="2">
        <b-card class="h-100 mb-0 text-center cs-kpi-card" @click="statusFilter = 'open'; mineOnly = false; loadCases()">
          <div class="small text-muted fw-semibold mb-1">Open Cases</div>
          <div class="fs-3 fw-bold text-warning"><AnimatedNumber :value="csSummary.open_cases" :duration="900" /></div>
        </b-card>
      </b-col>
      <b-col cols="6" md="4" lg="2">
        <b-card class="h-100 mb-0 text-center cs-kpi-card" @click="priorityFilter = 'urgent'; statusFilter = 'all'; loadCases()">
          <div class="small text-muted fw-semibold mb-1">Urgent</div>
          <div class="fs-3 fw-bold text-danger"><AnimatedNumber :value="csSummary.urgent_cases" :duration="900" /></div>
        </b-card>
      </b-col>
      <b-col cols="6" md="4" lg="2">
        <b-card class="h-100 mb-0 text-center cs-kpi-card">
          <div class="small text-muted fw-semibold mb-1">Unassigned</div>
          <div class="fs-3 fw-bold"><AnimatedNumber :value="csSummary.unassigned_cases" :duration="900" /></div>
        </b-card>
      </b-col>
      <b-col cols="6" md="4" lg="2">
        <b-card class="h-100 mb-0 text-center cs-kpi-card" @click="mineOnly = true; statusFilter = 'all'; loadCases()">
          <div class="small text-muted fw-semibold mb-1">My Active</div>
          <div class="fs-3 fw-bold text-primary"><AnimatedNumber :value="csSummary.my_cases" :duration="900" /></div>
        </b-card>
      </b-col>
      <b-col cols="6" md="4" lg="2">
        <b-card class="h-100 mb-0 text-center cs-kpi-card">
          <div class="small text-muted fw-semibold mb-1">Open Disputes</div>
          <div class="fs-3 fw-bold text-danger"><AnimatedNumber :value="csSummary.open_disputes" :duration="900" /></div>
        </b-card>
      </b-col>
      <b-col cols="6" md="4" lg="2">
        <b-card class="h-100 mb-0 text-center cs-kpi-card">
          <div class="small text-muted fw-semibold mb-1">Resolved Today</div>
          <div class="fs-3 fw-bold text-success"><AnimatedNumber :value="csSummary.resolved_today" :duration="900" /></div>
        </b-card>
      </b-col>
    </b-row>

    <!-- Live Queue Breakdown Chart -->
    <b-card v-if="csSummary" class="mb-4">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <span class="fs-6 fw-bold">Live Queue Breakdown</span>
        <b-badge variant="info" pill>{{ `${csSummary.active_chats ?? 0} active chats` }}</b-badge>
      </div>
      <div class="cs-chart-wrap">
        <KkooChart type="bar" :data="workloadChartData" :options="workloadChartOptions" class="w-100 h-100" />
      </div>
    </b-card>

    <b-row>
      <b-col cols="12" lg="5" class="mb-3">
        <b-card title="Customer lookup">
          <p class="text-muted small">
            Search by phone, order number, UUID, or payment TXN — then open or create a case.
          </p>
          <div class="d-flex gap-2 mb-3">
            <b-form-input
              v-model="lookupQ"
              placeholder="+255… / order # / UUID / TXN"
              @keyup.enter="runLookup"
            />
            <b-button variant="primary" :disabled="looking" @click="runLookup">
              {{ looking ? '…' : 'Search' }}
            </b-button>
          </div>
          <p v-if="lookupError" class="text-danger small">{{ lookupError }}</p>

          <div v-if="lookup?.needs_disambiguation" class="mb-3">
            <p class="fw-semibold mb-2">Multiple people matched — pick one:</p>
            <div
              v-for="u in lookup.users || []"
              :key="String(u.id)"
              class="border rounded p-2 mb-2 d-flex justify-content-between align-items-center"
            >
              <div>
                <div class="fw-semibold">{{ u.name || `User #${u.id}` }}</div>
                <div class="text-muted small">{{ u.phone_number }}</div>
              </div>
              <b-button size="sm" variant="outline-primary" @click="lookupQ = String(u.phone_number || u.id); runLookup()">
                Select
              </b-button>
            </div>
          </div>

          <div v-else-if="lookup">
            <div v-if="lookup.user" class="mb-3 p-2 border rounded">
              <div class="fw-semibold">
                <router-link
                  v-if="lookup.user.id"
                  :to="{ name: 'admin.users.detail', params: { id: String(lookup.user.id) } }"
                >
                  {{ lookup.user.name || `User #${lookup.user.id}` }}
                </router-link>
                <span v-else>{{ lookup.user.name || 'Customer' }}</span>
              </div>
              <div class="text-muted small">{{ lookup.user.phone_number }} · {{ lookup.user.account_status }}</div>
            </div>

            <h6 class="text-muted text-uppercase small">Orders</h6>
            <div v-if="!(lookup.orders || []).length" class="text-muted small mb-3">No orders</div>
            <div
              v-for="o in lookup.orders || []"
              :key="'o-' + o.id"
              class="border rounded p-2 mb-2 d-flex justify-content-between gap-2"
            >
              <div>
                <div class="fw-semibold">{{ o.order_number || o.id }}</div>
                <div class="text-muted small">{{ o.status }} · {{ o.payment_status }} · {{ o.total_amount }}</div>
              </div>
              <div class="d-flex flex-column gap-1">
                <b-button
                  size="sm"
                  variant="outline-primary"
                  :to="{ name: 'admin.orders.detail', params: { id: String(o.order_number || o.id) } }"
                >
                  Open
                </b-button>
                <b-button size="sm" variant="outline-success" @click="prefillFromOrder(o)">Case</b-button>
              </div>
            </div>

            <h6 class="text-muted text-uppercase small mt-3">Payments / receipts</h6>
            <div v-if="!(lookup.payments || []).length && !(lookup.receipts || []).length" class="text-muted small mb-2">
              None
            </div>
            <div
              v-for="p in lookup.payments || []"
              :key="'p-' + p.id"
              class="small border-bottom py-1"
            >
              TXN {{ p.reference }} · {{ p.status }} · {{ p.amount }}
            </div>
            <div
              v-for="r in lookup.receipts || []"
              :key="'r-' + r.id"
              class="small border-bottom py-1"
            >
              Receipt {{ r.payment_ref }} · {{ r.amount }} {{ r.currency }}
              <span v-if="r.is_test" class="badge bg-warning text-dark ms-1">TEST</span>
            </div>

            <h6 class="text-muted text-uppercase small mt-3">Recent failures</h6>
            <div v-if="!(lookup.recent_failures || []).length" class="text-muted small mb-2">
              None in the last 30 days
            </div>
            <div
              v-for="f in lookup.recent_failures || []"
              :key="'f-' + f.id"
              class="border rounded p-2 mb-2 small"
            >
              <div class="d-flex justify-content-between gap-2">
                <span class="fw-semibold text-uppercase">{{ f.kind || 'api' }}</span>
                <span class="text-muted">{{ formatFailureWhen(f.created_at) }}</span>
              </div>
              <div>
                <span v-if="f.error_code" class="badge bg-danger-subtle text-danger me-1">{{ f.error_code }}</span>
                <span v-if="f.http_status" class="text-muted">HTTP {{ f.http_status }}</span>
              </div>
              <div class="mt-1">{{ f.message || '—' }}</div>
              <div v-if="f.path" class="text-muted font-monospace" style="font-size: 0.75rem">
                {{ f.method }} {{ f.path }}
              </div>
              <div v-if="f.request_id" class="text-muted" style="font-size: 0.7rem">
                request_id {{ f.request_id }}
              </div>
              <div v-if="f.payment_ref" class="text-muted">TXN {{ f.payment_ref }}</div>
            </div>

            <h6 class="text-muted text-uppercase small mt-3">Open cases</h6>
            <div v-if="!(lookup.open_cases || []).length" class="text-muted small">None</div>
            <router-link
              v-for="cs in lookup.open_cases || []"
              :key="'c-' + cs.id"
              :to="{ name: 'admin.cs.cases.detail', params: { id: String(cs.id) } }"
              class="d-block border rounded p-2 mb-2 text-decoration-none"
            >
              <span class="fw-semibold">{{ cs.case_number }}</span> — {{ cs.subject }}
              <span class="badge bg-secondary ms-1">{{ cs.status }}</span>
            </router-link>
          </div>
        </b-card>

        <b-card title="New case" class="mt-3">
          <b-form-group label="Subject" class="mb-2">
            <b-form-input v-model="newCase.subject" placeholder="e.g. Payment not reflected" />
          </b-form-group>
          <b-form-group label="Description" class="mb-2">
            <b-form-textarea v-model="newCase.description" rows="3" />
          </b-form-group>
          <div class="d-flex flex-wrap gap-2 mb-2">
            <b-form-select v-model="newCase.category" :options="categoryOptions" class="w-auto" />
            <b-form-select v-model="newCase.priority" :options="priorityOptions" class="w-auto" />
            <b-form-select v-model="newCase.channel" :options="channelOptions" class="w-auto" />
          </div>
          <b-form-group label="Payment TXN (optional)" class="mb-2">
            <b-form-input v-model="newCase.payment_ref" />
          </b-form-group>
          <b-button variant="success" :disabled="creating || !newCase.subject.trim()" @click="createCase">
            {{ creating ? 'Creating…' : 'Create case' }}
          </b-button>
          <p v-if="createError" class="text-danger small mt-2 mb-0">{{ createError }}</p>
        </b-card>
      </b-col>

      <b-col cols="12" lg="7">
        <b-card>
          <template #header>
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <span class="fw-semibold">Cases</span>
              <div class="d-flex flex-wrap gap-2">
                <router-link v-if="auth.isAdminOrStaff" :to="{ name: 'admin.cs.team' }" class="btn btn-sm btn-outline-secondary">
                  CS team
                </router-link>
                <b-button size="sm" variant="outline-secondary" :pressed="mineOnly" @click="mineOnly = !mineOnly; loadCases()">
                  Mine
                </b-button>
                <b-button size="sm" variant="primary" @click="loadCases">Refresh</b-button>
              </div>
            </div>
          </template>
          <div class="d-flex flex-wrap gap-2 mb-3">
            <b-form-input
              v-model="caseSearch"
              placeholder="Filter cases…"
              class="w-auto"
              style="max-width: 200px"
              @keyup.enter="loadCases"
            />
            <b-form-select v-model="statusFilter" :options="statusOptions" class="w-auto" @change="loadCases" />
            <b-form-select v-model="priorityFilter" :options="priorityFilterOptions" class="w-auto" @change="loadCases" />
          </div>
          <b-alert v-if="casesError" :model-value="true" variant="danger" class="mb-3">{{ casesError }}</b-alert>
          <div v-if="casesLoading" class="py-4 text-center text-muted">
            <b-spinner small class="me-2" />
            Loading cases…
          </div>
          <EmptyState v-else-if="!cases.length" />
          <template v-else>
            <div class="table-responsive">
              <table class="table table-sm table-striped table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th class="kkoo-sort-th" style="min-width: 13rem" @click="toggleCasesSort('case_number')">
                      Case {{ casesSortIcon('case_number') }}
                    </th>
                    <th style="min-width: 10rem">Customer</th>
                    <th class="kkoo-sort-th" style="min-width: 8rem" @click="toggleCasesSort('status')">
                      Status {{ casesSortIcon('status') }}
                    </th>
                    <th style="min-width: 8rem">Assignee</th>
                    <th style="min-width: 11rem">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in pagedCases" :key="item.id">
                    <td>
                      <router-link :to="{ name: 'admin.cs.cases.detail', params: { id: String(item.id) } }" class="fw-bold">
                        {{ item.case_number }}
                      </router-link>
                      <div class="text-muted small">{{ item.subject }}</div>
                    </td>
                    <td>
                      <div>{{ item.customer_name || item.customer?.name || '—' }}</div>
                      <div class="text-muted small">{{ item.customer_phone || item.customer?.phone_number || '' }}</div>
                    </td>
                    <td>
                      <b-badge :variant="statusVariant(item.status)" pill>{{ item.status }}</b-badge>
                    </td>
                    <td>
                      <span v-if="item.assignee?.name">{{ item.assignee.name }}</span>
                      <span v-else-if="item.assigned_to_user_id">#{{ item.assigned_to_user_id }}</span>
                      <span v-else class="text-muted">—</span>
                    </td>
                    <td>
                      <div class="d-inline-flex flex-wrap gap-1">
                        <b-button
                          v-if="item.status === 'open'"
                          size="sm"
                          variant="outline-info"
                          @click="assignMe(item)"
                        >
                          Take
                        </b-button>
                        <b-button
                          v-if="item.status !== 'resolved' && item.status !== 'closed'"
                          size="sm"
                          variant="outline-success"
                          @click="quickResolveCase(item)"
                        >
                          Resolve
                        </b-button>
                        <b-button
                          size="sm"
                          variant="outline-primary"
                          :to="{ name: 'admin.cs.cases.detail', params: { id: String(item.id) } }"
                        >
                          Open
                        </b-button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div v-if="cases.length > casesPerPage" class="d-flex justify-content-end pt-3">
              <b-pagination
                v-model="casesPage"
                :total-rows="cases.length"
                :per-page="casesPerPage"
                size="sm"
                class="mb-0"
              />
            </div>
          </template>
        </b-card>
      </b-col>
    </b-row>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import EmptyState from '@/components/EmptyState.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import AnimatedNumber from '@/components/dashboard/AnimatedNumber.vue'
import KkooChart from '@/components/dashboard/KkooChart.vue'
import { supportCsApi, type CsLookupResult, type CsSummary, type SupportCase } from '@/api/supportCs'
import { useAuthStore } from '@/stores/auth'
import { formatApiError } from '@/utils/formatApiError'


const router = useRouter()
const auth = useAuthStore()
const csSummary = ref<CsSummary | null>(null)

const workloadChartData = computed(() => {
  const s = csSummary.value
  return {
    labels: ['Open Cases', 'Urgent', 'Unassigned', 'Active Chats', 'Pending Returns', 'Open Disputes', 'Resolved Today'],
    datasets: [
      {
        label: 'Queue Volume',
        data: [
          Number(s?.open_cases ?? 0),
          Number(s?.urgent_cases ?? 0),
          Number(s?.unassigned_cases ?? 0),
          Number(s?.active_chats ?? 0),
          Number(s?.pending_returns ?? 0),
          Number(s?.open_disputes ?? 0),
          Number(s?.resolved_today ?? 0),
        ],
        backgroundColor: ['#f7a829', '#dc3545', '#6c757d', '#5c308f', '#0dcaf0', '#b02a37', '#198754'],
        borderRadius: 6,
      },
    ],
  }
})

const workloadChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: { precision: 0 },
    },
  },
}

const casesPage = ref(1)
const casesPerPage = 10
const casesSortField = ref<'case_number' | 'status'>('case_number')
const casesSortAsc = ref(false)

function toggleCasesSort(field: 'case_number' | 'status') {
  if (casesSortField.value === field) {
    casesSortAsc.value = !casesSortAsc.value
  } else {
    casesSortField.value = field
    casesSortAsc.value = true
  }
  casesPage.value = 1
}

function casesSortIcon(field: 'case_number' | 'status') {
  if (casesSortField.value !== field) return '↕'
  return casesSortAsc.value ? '↑' : '↓'
}

const pagedCases = computed(() => {
  const list = [...cases.value]
  const field = casesSortField.value
  const dir = casesSortAsc.value ? 1 : -1
  list.sort((a, b) => String(a[field] || '').localeCompare(String(b[field] || '')) * dir)
  const start = (casesPage.value - 1) * casesPerPage
  return list.slice(start, start + casesPerPage)
})

async function loadSummary() {
  try {
    const { data } = await supportCsApi.summary()
    csSummary.value = data ?? null
  } catch {
    csSummary.value = null
  }
}

async function quickResolveCase(c: SupportCase) {
  try {
    await supportCsApi.patchCase(c.id, { status: 'resolved' })
    await Promise.all([loadCases(), loadSummary()])
  } catch (e: unknown) {
    casesError.value = formatApiError(e, 'Could not resolve case')
  }
}

const lookupQ = ref('')
const looking = ref(false)
const lookupError = ref('')
const lookup = ref<CsLookupResult | null>(null)

function formatFailureWhen(raw?: string) {
  if (!raw) return ''
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return raw
  return d.toLocaleString()
}

const cases = ref<SupportCase[]>([])
const casesLoading = ref(false)
const casesError = ref('')
const caseSearch = ref('')
const statusFilter = ref('open')
const priorityFilter = ref('all')
const mineOnly = ref(false)

const creating = ref(false)
const createError = ref('')
const newCase = reactive({
  subject: '',
  description: '',
  category: 'order',
  priority: 'normal',
  channel: 'phone',
  payment_ref: '',
  customer_user_id: null as number | null,
  customer_phone: '',
  customer_name: '',
  order_id: null as number | null,
  order_number: '',
  order_uuid: '',
})

const statusOptions = [
  { value: 'open', text: 'Open' },
  { value: 'in_progress', text: 'In progress' },
  { value: 'waiting_customer', text: 'Waiting customer' },
  { value: 'resolved', text: 'Resolved' },
  { value: 'closed', text: 'Closed' },
  { value: 'all', text: 'All' },
]
const priorityFilterOptions = [
  { value: 'all', text: 'All priorities' },
  { value: 'urgent', text: 'Urgent' },
  { value: 'high', text: 'High' },
  { value: 'normal', text: 'Normal' },
  { value: 'low', text: 'Low' },
]
const priorityOptions = [
  { value: 'low', text: 'Low' },
  { value: 'normal', text: 'Normal' },
  { value: 'high', text: 'High' },
  { value: 'urgent', text: 'Urgent' },
]
const categoryOptions = [
  { value: 'order', text: 'Order' },
  { value: 'payment', text: 'Payment' },
  { value: 'ride', text: 'Ride' },
  { value: 'delivery', text: 'Delivery' },
  { value: 'account', text: 'Account' },
  { value: 'other', text: 'Other' },
]
const channelOptions = [
  { value: 'phone', text: 'Phone' },
  { value: 'whatsapp', text: 'WhatsApp' },
  { value: 'in_app', text: 'In-app' },
  { value: 'email', text: 'Email' },
  { value: 'other', text: 'Other' },
]

const fields = [
  { key: 'case', label: 'Case' },
  { key: 'customer', label: 'Customer' },
  { key: 'category', label: 'Category' },
  { key: 'priority', label: 'Priority' },
  { key: 'status', label: 'Status' },
  { key: 'assignee', label: 'Assignee' },
  { key: 'actions', label: '' },
]

function statusVariant(status?: string) {
  switch ((status || '').toLowerCase()) {
    case 'open':
      return 'warning'
    case 'in_progress':
      return 'info'
    case 'waiting_customer':
      return 'secondary'
    case 'resolved':
      return 'success'
    case 'closed':
      return 'dark'
    default:
      return 'light'
  }
}

async function runLookup() {
  const q = lookupQ.value.trim()
  if (!q) return
  looking.value = true
  lookupError.value = ''
  try {
    const { data } = await supportCsApi.lookup(q)
    lookup.value = data
    if (data.user && typeof data.user.id === 'number') {
      newCase.customer_user_id = data.user.id
      newCase.customer_phone = String(data.user.phone_number || '')
      newCase.customer_name = String(data.user.name || '')
    }
    if ((data.orders || []).length === 1) {
      prefillFromOrder(data.orders![0])
    }
    if ((data.payments || []).length === 1 && !newCase.payment_ref) {
      newCase.payment_ref = String(data.payments![0].reference || '')
    }
  } catch (e) {
    lookupError.value = formatApiError(e, 'Lookup failed')
    lookup.value = null
  } finally {
    looking.value = false
  }
}

function prefillFromOrder(o: Record<string, unknown>) {
  newCase.order_id = Number(o.id) || null
  newCase.order_number = String(o.order_number || '')
  newCase.order_uuid = String(o.uuid || '')
  if (!newCase.subject.trim()) {
    newCase.subject = `Help with order ${newCase.order_number || o.id}`
  }
  newCase.category = 'order'
}

async function createCase() {
  creating.value = true
  createError.value = ''
  try {
    const { data } = await supportCsApi.createCase({
      subject: newCase.subject.trim(),
      description: newCase.description.trim(),
      category: newCase.category,
      priority: newCase.priority,
      channel: newCase.channel,
      payment_ref: newCase.payment_ref.trim() || undefined,
      customer_user_id: newCase.customer_user_id || undefined,
      customer_phone: newCase.customer_phone || undefined,
      customer_name: newCase.customer_name || undefined,
      order_id: newCase.order_id || undefined,
      order_number: newCase.order_number || undefined,
      order_uuid: newCase.order_uuid || undefined,
      lookup_q: lookupQ.value.trim() || undefined,
    })
    if (data.id) {
      await supportCsApi.patchCase(data.id, { assign_to_me: true }).catch(() => undefined)
      await router.push({ name: 'admin.cs.cases.detail', params: { id: String(data.id) } })
    }
  } catch (e) {
    createError.value = formatApiError(e, 'Could not create case')
  } finally {
    creating.value = false
  }
}

async function loadCases() {
  casesLoading.value = true
  casesError.value = ''
  try {
    const { data } = await supportCsApi.listCases({
      status: statusFilter.value,
      priority: priorityFilter.value,
      q: caseSearch.value.trim() || undefined,
      mine: mineOnly.value,
    })
    cases.value = data.results || []
    casesPage.value = 1
  } catch (e) {
    casesError.value = formatApiError(e, 'Failed to load cases')
    cases.value = []
  } finally {
    casesLoading.value = false
  }
}

async function assignMe(row: SupportCase) {
  try {
    await supportCsApi.patchCase(row.id, { assign_to_me: true })
    await loadCases()
  } catch (e) {
    casesError.value = formatApiError(e, 'Assign failed')
  }
}

onMounted(() => {
  void loadCases()
  void loadSummary()
})
</script>

<style scoped>
.cs-kpi-card {
  cursor: pointer;
  transition: transform 0.16s ease, box-shadow 0.16s ease;
}

.cs-kpi-card:hover {
  transform: translateY(-2px);
}

.cs-chart-wrap {
  height: 15rem;
}
</style>
