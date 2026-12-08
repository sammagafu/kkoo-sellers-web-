<template>
  <VerticalLayout>
    <b-row>
      <b-col cols="12" lg="8" class="mb-3">
        <b-card>
          <template #header>
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div>
                <router-link :to="{ name: 'admin.cs.workbench' }" class="small text-decoration-none">← Workbench</router-link>
                <h5 class="mb-0 mt-1">{{ caseRow?.case_number || 'Case' }}</h5>
              </div>
              <b-badge v-if="caseRow" :variant="statusVariant(caseRow.status)">{{ caseRow.status }}</b-badge>
            </div>
          </template>
          <p v-if="error" class="text-danger">{{ error }}</p>
          <p v-else-if="loading" class="text-muted">Loading…</p>
          <template v-else-if="caseRow">
            <h4>{{ caseRow.subject }}</h4>
            <p class="text-muted">{{ caseRow.description || 'No description' }}</p>
            <div class="d-flex flex-wrap gap-2 mb-3">
              <b-badge variant="light">{{ caseRow.category }}</b-badge>
              <b-badge variant="light">{{ caseRow.priority }}</b-badge>
              <b-badge variant="light">{{ caseRow.channel }}</b-badge>
            </div>

            <h6 class="text-muted text-uppercase small">Notes</h6>
            <div v-if="!(caseRow.notes || []).length" class="text-muted small mb-3">No notes yet</div>
            <div
              v-for="n in caseRow.notes || []"
              :key="n.id"
              class="border rounded p-2 mb-2"
            >
              <div class="d-flex justify-content-between small text-muted">
                <span>{{ n.author?.name || `#${n.author_id}` }}</span>
                <span :title="formatExactDateTime(n.created_at)">{{ formatRelativeTime(n.created_at) }}</span>
              </div>
              <div class="mt-1" style="white-space: pre-wrap">{{ n.body }}</div>
            </div>
            <b-form-group label="Add internal note" class="mt-3">
              <b-form-textarea v-model="noteBody" rows="3" />
            </b-form-group>
            <b-button variant="outline-primary" size="sm" :disabled="!noteBody.trim() || savingNote" @click="addNote">
              {{ savingNote ? 'Saving…' : 'Add note' }}
            </b-button>
          </template>
        </b-card>
      </b-col>

      <b-col cols="12" lg="4">
        <b-card title="Customer" class="mb-3">
          <template v-if="caseRow">
            <div class="fw-semibold">
              <router-link
                v-if="caseRow.customer_user_id"
                :to="{ name: 'admin.users.detail', params: { id: String(caseRow.customer_user_id) } }"
              >
                {{ caseRow.customer_name || caseRow.customer?.name || `User #${caseRow.customer_user_id}` }}
              </router-link>
              <span v-else>{{ caseRow.customer_name || '—' }}</span>
            </div>
            <div class="text-muted small mb-2">{{ caseRow.customer_phone || caseRow.customer?.phone_number }}</div>
            <a
              v-if="waLink(caseRow.customer_phone || caseRow.customer?.phone_number)"
              :href="waLink(caseRow.customer_phone || caseRow.customer?.phone_number)!"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-sm btn-success"
            >
              WhatsApp
            </a>
          </template>
        </b-card>

        <b-card title="Linked" class="mb-3">
          <template v-if="caseRow">
            <div v-if="caseRow.order_number || caseRow.order_id" class="mb-2">
              <div class="text-muted small">Order</div>
              <router-link
                :to="{ name: 'admin.orders.detail', params: { id: String(caseRow.order_number || caseRow.order_id) } }"
              >
                {{ caseRow.order_number || caseRow.order_id }}
              </router-link>
              <div v-if="caseRow.order_uuid" class="small text-muted">UUID {{ caseRow.order_uuid }}</div>
            </div>
            <div v-if="caseRow.payment_ref" class="mb-2">
              <div class="text-muted small">TXN</div>
              <code>{{ caseRow.payment_ref }}</code>
            </div>
            <div v-if="caseRow.dispute_id" class="mb-2">
              <div class="text-muted small">Dispute</div>
              #{{ caseRow.dispute_id }}
            </div>
            <p v-if="!caseRow.order_id && !caseRow.payment_ref && !caseRow.dispute_id" class="text-muted small mb-0">
              Nothing linked
            </p>
          </template>
        </b-card>

        <b-card title="Manage">
          <template v-if="caseRow">
            <b-form-group label="Status" class="mb-2">
              <b-form-select v-model="editStatus" :options="statusOptions" />
            </b-form-group>
            <b-form-group label="Priority" class="mb-2">
              <b-form-select v-model="editPriority" :options="priorityOptions" />
            </b-form-group>
            <b-form-group label="Assignee" class="mb-2">
              <b-form-select v-model="editAssignee" :options="assigneeOptions" />
            </b-form-group>
            <b-form-group v-if="editStatus === 'resolved' || editStatus === 'closed'" label="Resolution note" class="mb-2">
              <b-form-textarea v-model="resolutionNote" rows="2" />
            </b-form-group>
            <div class="d-flex flex-wrap gap-2">
              <b-button variant="primary" size="sm" :disabled="saving" @click="save">
                {{ saving ? 'Saving…' : 'Save' }}
              </b-button>
              <b-button variant="outline-info" size="sm" @click="assignMe">Assign me</b-button>
            </div>
            <p v-if="saveError" class="text-danger small mt-2 mb-0">{{ saveError }}</p>
          </template>
        </b-card>
      </b-col>
    </b-row>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { supportCsApi, type SupportCase, type SupportTeamMember } from '@/api/supportCs'
import { formatApiError } from '@/utils/formatApiError'
import { formatExactDateTime, formatRelativeTime } from '@/utils/humanFormat'

const route = useRoute()
const caseId = computed(() => Number(route.params.id))

const caseRow = ref<SupportCase | null>(null)
const loading = ref(false)
const error = ref('')
const noteBody = ref('')
const savingNote = ref(false)
const saving = ref(false)
const saveError = ref('')
const team = ref<SupportTeamMember[]>([])

const editStatus = ref('open')
const editPriority = ref('normal')
const editAssignee = ref<string>('')
const resolutionNote = ref('')

const statusOptions = [
  { value: 'open', text: 'Open' },
  { value: 'in_progress', text: 'In progress' },
  { value: 'waiting_customer', text: 'Waiting customer' },
  { value: 'resolved', text: 'Resolved' },
  { value: 'closed', text: 'Closed' },
]
const priorityOptions = [
  { value: 'low', text: 'Low' },
  { value: 'normal', text: 'Normal' },
  { value: 'high', text: 'High' },
  { value: 'urgent', text: 'Urgent' },
]

const assigneeOptions = computed(() => {
  const opts = [{ value: '', text: 'Unassigned' }]
  for (const m of team.value) {
    if (!m.active) continue
    const label = m.user?.name || m.user?.phone_number || `User #${m.user_id}`
    opts.push({ value: String(m.user_id), text: `${label} (${m.role})` })
  }
  return opts
})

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

function waLink(phone?: string) {
  const raw = (phone || '').replace(/\D/g, '')
  if (raw.length < 9) return null
  return `https://wa.me/${raw}`
}

function syncEditors(row: SupportCase) {
  editStatus.value = row.status || 'open'
  editPriority.value = row.priority || 'normal'
  editAssignee.value = row.assigned_to_user_id ? String(row.assigned_to_user_id) : ''
  resolutionNote.value = row.resolution_note || ''
}

async function load() {
  if (!caseId.value) return
  loading.value = true
  error.value = ''
  try {
    const [{ data }, teamRes] = await Promise.all([
      supportCsApi.getCase(caseId.value),
      supportCsApi.listTeam().catch(() => ({ data: { results: [] as SupportTeamMember[] } })),
    ])
    caseRow.value = data
    team.value = teamRes.data.results || []
    syncEditors(data)
  } catch (e) {
    error.value = formatApiError(e, 'Failed to load case')
    caseRow.value = null
  } finally {
    loading.value = false
  }
}

async function addNote() {
  if (!caseRow.value || !noteBody.value.trim()) return
  savingNote.value = true
  try {
    await supportCsApi.addNote(caseRow.value.id, { body: noteBody.value.trim() })
    noteBody.value = ''
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Could not add note')
  } finally {
    savingNote.value = false
  }
}

async function save() {
  if (!caseRow.value) return
  saving.value = true
  saveError.value = ''
  try {
    const payload: Parameters<typeof supportCsApi.patchCase>[1] = {
      status: editStatus.value,
      priority: editPriority.value,
    }
    if (editAssignee.value) {
      payload.assigned_to_user_id = Number(editAssignee.value)
    } else {
      payload.clear_assignee = true
    }
    if (editStatus.value === 'resolved' || editStatus.value === 'closed') {
      payload.resolution_note = resolutionNote.value
    }
    const { data } = await supportCsApi.patchCase(caseRow.value.id, payload)
    caseRow.value = { ...caseRow.value, ...data }
    syncEditors(caseRow.value)
  } catch (e) {
    saveError.value = formatApiError(e, 'Save failed')
  } finally {
    saving.value = false
  }
}

async function assignMe() {
  if (!caseRow.value) return
  try {
    const { data } = await supportCsApi.patchCase(caseRow.value.id, { assign_to_me: true })
    caseRow.value = { ...caseRow.value, ...data }
    syncEditors(caseRow.value)
  } catch (e) {
    saveError.value = formatApiError(e, 'Assign failed')
  }
}

watch(caseId, () => void load())
onMounted(() => void load())
</script>
