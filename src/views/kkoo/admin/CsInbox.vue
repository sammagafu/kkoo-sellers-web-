<template>
  <VerticalLayout>
    <b-card title="Support inbox">
      <p class="text-muted mb-3">
        Buyer support threads (<code>context_type=support</code>). Join a conversation, then reply in chat.
      </p>

      <div class="d-flex flex-wrap gap-2 mb-3 align-items-end">
        <b-form-group label="Open by customer user ID" class="mb-0">
          <b-form-input v-model.number="customerId" type="number" min="1" style="max-width: 10rem" />
        </b-form-group>
        <b-button variant="primary" size="sm" :disabled="!customerId || opening" @click="openChat">
          {{ opening ? 'Opening…' : 'Open / create' }}
        </b-button>
        <b-form-checkbox v-model="mineOnly" switch class="ms-auto" @change="load">
          Mine only
        </b-form-checkbox>
        <b-button variant="outline-secondary" size="sm" :disabled="loading" @click="load">Refresh</b-button>
      </div>

      <b-alert v-if="error" variant="danger" show dismissible @dismissed="error = ''">{{ error }}</b-alert>
      <b-alert v-if="ok" variant="success" show dismissible @dismissed="ok = ''">{{ ok }}</b-alert>
      <b-alert v-if="createdCase" variant="success" show dismissible @dismissed="createdCase = null">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <span>
            Created case <strong>{{ createdCase.case_number || `#${createdCase.id}` }}</strong>
            — {{ createdCase.subject }}
          </span>
          <router-link
            :to="{ name: 'admin.cs.cases.detail', params: { id: String(createdCase.id) } }"
            class="btn btn-sm btn-success"
          >
            Open case
          </router-link>
        </div>
      </b-alert>

      <div v-if="loading" class="text-muted py-4">Loading…</div>
      <div v-else class="table-responsive">
        <table class="table table-sm align-middle">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Last message</th>
              <th>Updated</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in rows"
              :key="row.id"
              :class="{ 'table-active': activeId === row.id }"
            >
              <td>
                <div class="fw-semibold">{{ customerDisplayName(row) }}</div>
                <div class="small text-muted">{{ customerSubline(row) }}</div>
              </td>
              <td class="small">
                <template v-if="row.last_message?.body">
                  <span class="text-muted fw-semibold me-1">{{ lastMessageSenderLabel(row) }}:</span>
                  <span>{{ row.last_message.body }}</span>
                </template>
                <span v-else class="text-muted">—</span>
              </td>
              <td class="small text-muted">{{ formatWhen(row.updated_at || row.last_message?.created_at) }}</td>
              <td class="text-end text-nowrap">
                <b-button size="sm" variant="outline-primary" class="me-1" @click="join(row.id)">Join</b-button>
                <b-button size="sm" variant="outline-secondary" @click="selectThread(row.id)">View</b-button>
              </td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="4" class="text-muted text-center py-4">No support conversations yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </b-card>

    <b-card v-if="activeId" class="mt-3">
      <template #header>
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <div class="fw-semibold d-flex align-items-center gap-2 flex-wrap">
              <span>{{ activeCustomerName }}</span>
              <span class="text-muted small fw-normal">· Thread #{{ activeId }}</span>
              <span
                class="badge rounded-pill d-inline-flex align-items-center gap-1"
                :class="streamStatus === 'live' ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-secondary-subtle text-secondary border border-secondary-subtle'"
              >
                <span
                  class="rounded-circle d-inline-block"
                  :class="streamStatus === 'live' ? 'bg-success' : 'bg-secondary'"
                  style="width: 7px; height: 7px"
                />
                {{ streamStatus === 'live' ? 'Live' : 'Auto-refresh' }}
              </span>
            </div>
            <div v-if="activeCustomerContact" class="small text-muted">
              {{ activeCustomerContact }}
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2">
            <b-button
              size="sm"
              variant="outline-success"
              @click="openCreateCaseModal"
            >
              Create case from chat
            </b-button>
            <b-button
              size="sm"
              variant="outline-primary"
              @click="join(activeId)"
            >
              Join thread
            </b-button>
          </div>
        </div>
      </template>

      <div v-if="msgError" class="text-danger small mb-2">{{ msgError }}</div>

      <div
        ref="messagesContainer"
        class="border rounded p-3 mb-3 d-flex flex-column gap-2 bg-body-tertiary"
        style="max-height: 26rem; min-height: 12rem; overflow-y: auto"
      >
        <div
          v-for="m in messages"
          :key="m.id"
          class="d-flex flex-column"
          :class="isCustomerSender(m.sender_user_id) ? 'align-items-start' : 'align-items-end'"
        >
          <div
            class="rounded-3 px-3 py-2 border"
            :class="isCustomerSender(m.sender_user_id)
              ? 'bg-body text-body'
              : 'bg-primary-subtle text-body border-primary-subtle'"
            style="max-width: 80%"
          >
            <div class="small fw-semibold mb-1" :class="isCustomerSender(m.sender_user_id) ? 'text-muted' : 'text-primary'">
              {{ messageSenderLabel(m) }}
              <span class="fw-normal text-muted ms-1">· {{ formatWhen(m.created_at) }}</span>
            </div>
            <div class="text-break" style="white-space: pre-wrap">{{ m.body }}</div>
          </div>
        </div>
        <div v-if="!messages.length" class="text-muted small text-center my-auto py-4">No messages yet.</div>
      </div>

      <div class="d-flex gap-2">
        <b-form-input v-model="draft" placeholder="Reply as Customer Care…" @keyup.enter="send" />
        <b-button variant="primary" :disabled="!draft.trim() || sending" @click="send">
          {{ sending ? '…' : 'Send' }}
        </b-button>
      </div>
    </b-card>

    <b-modal v-model="showCreateCaseModal" title="Create case from chat" hide-footer>
      <div class="small text-muted mb-3">
        Customer: <strong>{{ activeCustomerName }}</strong>
        <span v-if="activeCustomerContact"> ({{ activeCustomerContact }})</span>
        · Channel: <span class="badge bg-info-subtle text-info">chat</span>
      </div>

      <b-form-group label="Subject" class="mb-2">
        <b-form-input v-model="caseForm.subject" placeholder="Short summary of the customer's issue" />
      </b-form-group>

      <b-form-group label="Description" class="mb-2">
        <b-form-textarea
          v-model="caseForm.description"
          rows="4"
          placeholder="Latest customer message or case details"
        />
      </b-form-group>

      <div class="row g-2 mb-3">
        <div class="col-6">
          <b-form-group label="Category" class="mb-0">
            <b-form-select v-model="caseForm.category" :options="categoryOptions" />
          </b-form-group>
        </div>
        <div class="col-6">
          <b-form-group label="Priority" class="mb-0">
            <b-form-select v-model="caseForm.priority" :options="priorityOptions" />
          </b-form-group>
        </div>
      </div>

      <div v-if="caseFormError" class="text-danger small mb-2">{{ caseFormError }}</div>

      <div class="d-flex justify-content-end gap-2">
        <b-button variant="outline-secondary" :disabled="creatingCase" @click="showCreateCaseModal = false">
          Cancel
        </b-button>
        <b-button
          variant="success"
          :disabled="creatingCase || !caseForm.subject.trim()"
          @click="submitCreateCase"
        >
          {{ creatingCase ? 'Creating…' : 'Create case' }}
        </b-button>
      </div>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import {
  openSupportChatStream,
  supportCsApi,
  type SupportCase,
  type SupportChatConversationRow,
  type SupportChatMessage,
  type SupportChatStreamController,
} from '@/api/supportCs'
import client from '@/api/client'
import { useAuthStore } from '@/stores/auth'
import { readAdminAuthTokens } from '@/utils/adminAuthSessionStorage'
import { formatApiError } from '@/utils/formatApiError'

const POLL_INTERVAL_MS = 8000

const auth = useAuthStore()

const rows = ref<SupportChatConversationRow[]>([])
const loading = ref(false)
const opening = ref(false)
const error = ref('')
const ok = ref('')
const mineOnly = ref(false)
const customerId = ref<number | null>(null)
const activeId = ref<number | null>(null)
const messages = ref<SupportChatMessage[]>([])
const draft = ref('')
const sending = ref(false)
const msgError = ref('')
const messagesContainer = ref<HTMLElement | null>(null)

const streamStatus = ref<'live' | 'polling'>('polling')
let activeStream: SupportChatStreamController | null = null
let pollTimer: ReturnType<typeof setInterval> | null = null

const teamNameByUserId = ref<Record<number, string>>({})

const showCreateCaseModal = ref(false)
const creatingCase = ref(false)
const caseFormError = ref('')
const createdCase = ref<SupportCase | null>(null)
const caseForm = reactive({
  subject: '',
  description: '',
  category: 'other',
  priority: 'normal',
})

const categoryOptions = [
  { value: 'order', text: 'Order' },
  { value: 'payment', text: 'Payment' },
  { value: 'ride', text: 'Ride' },
  { value: 'delivery', text: 'Delivery' },
  { value: 'account', text: 'Account' },
  { value: 'other', text: 'Other' },
]

const priorityOptions = [
  { value: 'low', text: 'Low' },
  { value: 'normal', text: 'Normal' },
  { value: 'high', text: 'High' },
  { value: 'urgent', text: 'Urgent' },
]

const currentAgentUserId = computed<number | null>(() => {
  const id = Number(auth.user?.id)
  return Number.isFinite(id) && id > 0 ? id : null
})

const currentAgentName = computed<string>(() => {
  const u = auth.user
  if (!u) return 'Support Agent'
  const full = `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.full_name?.trim() || u.username?.trim()
  return full || 'Support Agent'
})

const activeRow = computed<SupportChatConversationRow | null>(() => {
  if (!activeId.value) return null
  return rows.value.find((r) => r.id === activeId.value) ?? null
})

const activeCustomerUserId = computed<number | null>(() => {
  const row = activeRow.value
  if (!row) return null
  return row.customer?.id ?? row.context_id ?? null
})

const activeCustomerName = computed<string>(() => {
  if (!activeRow.value) return activeId.value ? `Conversation #${activeId.value}` : 'Customer'
  return customerDisplayName(activeRow.value)
})

const activeCustomerContact = computed<string>(() => {
  if (!activeRow.value) return ''
  return customerSubline(activeRow.value)
})

function customerDisplayName(row: SupportChatConversationRow): string {
  const c = row.customer
  const full = `${c?.first_name || ''} ${c?.last_name || ''}`.trim() || c?.name?.trim()
  if (full) return full
  if (c?.phone_number?.trim()) return c.phone_number.trim()
  if (c?.email?.trim()) return c.email.trim()
  return `Customer #${row.context_id}`
}

function customerSubline(row: SupportChatConversationRow): string {
  const parts: string[] = []
  const phone = row.customer?.phone_number?.trim()
  const email = row.customer?.email?.trim()
  if (phone) parts.push(phone)
  if (email) parts.push(email)
  if (!parts.length) return `Customer ID #${row.context_id}`
  return parts.join(' · ')
}

function isCustomerSender(senderUserId?: number): boolean {
  if (!senderUserId || !activeCustomerUserId.value) return false
  return senderUserId === activeCustomerUserId.value
}

function resolveAgentName(senderUserId?: number, senderName?: string): string {
  if (senderName?.trim()) return senderName.trim()
  if (senderUserId && currentAgentUserId.value && senderUserId === currentAgentUserId.value) {
    return currentAgentName.value === 'Support Agent'
      ? 'Support Agent (You)'
      : `${currentAgentName.value} (You)`
  }
  if (senderUserId && teamNameByUserId.value[senderUserId]) {
    return teamNameByUserId.value[senderUserId]
  }
  return 'Support Agent'
}

function messageSenderLabel(m: SupportChatMessage): string {
  if (isCustomerSender(m.sender_user_id)) {
    return activeCustomerName.value
  }
  return resolveAgentName(m.sender_user_id, m.sender_name)
}

function lastMessageSenderLabel(row: SupportChatConversationRow): string {
  const senderId = row.last_message?.sender_user_id
  const custId = row.customer?.id ?? row.context_id
  if (senderId && custId && senderId === custId) {
    return customerDisplayName(row)
  }
  return resolveAgentName(senderId, row.last_message?.sender_name)
}

function formatWhen(v?: string) {
  if (!v) return '—'
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString()
}

function sortAndDedupeMessages(list: SupportChatMessage[]): SupportChatMessage[] {
  const map = new Map<number, SupportChatMessage>()
  for (const m of list) {
    if (m && typeof m.id === 'number') {
      map.set(m.id, m)
    }
  }
  return Array.from(map.values()).sort((a, b) => a.id - b.id)
}

function scrollMessagesToBottom() {
  void nextTick(() => {
    const el = messagesContainer.value
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  })
}

async function loadTeamDirectory() {
  try {
    const { data } = await supportCsApi.listTeam({ include_inactive: true })
    const map: Record<number, string> = {}
    for (const member of data.results ?? []) {
      const name = member.user?.name?.trim()
      if (member.user_id && name) {
        map[member.user_id] = name
      }
    }
    teamNameByUserId.value = map
  } catch {
    // non-fatal: non-staff CS agents may not have team list access
  }
}

async function load(silent = false) {
  if (!silent) {
    loading.value = true
    error.value = ''
  }
  try {
    const { data } = await supportCsApi.listSupportChats({ mine: mineOnly.value, page_size: 50 })
    rows.value = data.results ?? []
  } catch (e) {
    if (!silent) {
      error.value = formatApiError(e, 'Could not load inbox')
    }
  } finally {
    if (!silent) {
      loading.value = false
    }
  }
}

function selectThread(id: number) {
  if (activeId.value === id) {
    void loadMessages()
    startRealtimeForActiveThread()
    return
  }
  activeId.value = id
}

async function openChat() {
  if (!customerId.value) return
  opening.value = true
  error.value = ''
  ok.value = ''
  try {
    const { data } = await supportCsApi.openSupportChat(customerId.value)
    ok.value = `Conversation #${data.id} ready`
    await load(true)
    if (activeId.value === data.id) {
      await loadMessages()
      startRealtimeForActiveThread()
    } else {
      activeId.value = data.id
    }
  } catch (e) {
    error.value = formatApiError(e, 'Could not open chat')
  } finally {
    opening.value = false
  }
}

async function join(id: number) {
  error.value = ''
  ok.value = ''
  try {
    await supportCsApi.joinSupportChat(id)
    ok.value = `Joined conversation #${id}`
    if (activeId.value === id) {
      await loadMessages()
      startRealtimeForActiveThread()
    } else {
      activeId.value = id
    }
  } catch (e) {
    error.value = formatApiError(e, 'Join failed')
  }
}

async function loadMessages(silent = false) {
  const id = activeId.value
  if (!id) return
  if (!silent) msgError.value = ''
  try {
    const { data } = await client.get<{ results?: SupportChatMessage[] }>(
      `/chat/conversations/${id}/messages/`,
    )
    if (activeId.value !== id) return
    const incoming = data.results ?? (Array.isArray(data) ? (data as SupportChatMessage[]) : [])
    const prevLastId = messages.value.length ? messages.value[messages.value.length - 1].id : 0
    messages.value = sortAndDedupeMessages(incoming)
    const nextLastId = messages.value.length ? messages.value[messages.value.length - 1].id : 0
    if (!silent || nextLastId !== prevLastId) {
      scrollMessagesToBottom()
    }
  } catch (e) {
    if (!silent) {
      msgError.value = formatApiError(e, 'Could not load messages')
    }
  }
}

function stopRealtime() {
  if (activeStream) {
    activeStream.close()
    activeStream = null
  }
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  streamStatus.value = 'polling'
}

function startPollingFallback(conversationId: number) {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  streamStatus.value = 'polling'
  pollTimer = setInterval(() => {
    if (activeId.value !== conversationId) return
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
    void loadMessages(true)
    void load(true)
  }, POLL_INTERVAL_MS)
}

function startRealtimeForActiveThread() {
  stopRealtime()
  const id = activeId.value
  if (!id) return

  const token = readAdminAuthTokens().access || auth.accessToken
  if (!token) {
    startPollingFallback(id)
    return
  }

  activeStream = openSupportChatStream(id, token, {
    onOpen: () => {
      if (activeId.value !== id) return
      streamStatus.value = 'live'
      if (pollTimer) {
        clearInterval(pollTimer)
        pollTimer = null
      }
    },
    onMessage: (msg) => {
      if (activeId.value !== id) return
      const alreadyExists = messages.value.some((existing) => existing.id === msg.id)
      if (!alreadyExists) {
        messages.value = sortAndDedupeMessages([...messages.value, msg])
        scrollMessagesToBottom()
      }
      const row = rows.value.find((r) => r.id === id)
      if (row) {
        row.last_message = msg
        row.updated_at = msg.created_at || new Date().toISOString()
      }
    },
    onError: () => {
      if (activeId.value !== id) return
      activeStream?.close()
      activeStream = null
      startPollingFallback(id)
    },
  })
}

function handleVisibilityChange() {
  if (typeof document === 'undefined' || document.visibilityState !== 'visible') return
  if (!activeId.value) return
  if (streamStatus.value !== 'live') {
    void loadMessages(true)
    void load(true)
    startRealtimeForActiveThread()
  }
}

async function send() {
  const id = activeId.value
  if (!id || !draft.value.trim()) return
  sending.value = true
  msgError.value = ''
  try {
    const { data } = await client.post<SupportChatMessage>(`/chat/conversations/${id}/messages/`, {
      body: draft.value.trim(),
      message_type: 'text',
    })
    draft.value = ''
    if (data && typeof data.id === 'number') {
      messages.value = sortAndDedupeMessages([...messages.value, data])
      scrollMessagesToBottom()
    } else {
      await loadMessages(true)
    }
    await load(true)
  } catch (e) {
    msgError.value = formatApiError(e, 'Send failed')
  } finally {
    sending.value = false
  }
}

function latestCustomerMessageText(): string {
  const custId = activeCustomerUserId.value
  for (let i = messages.value.length - 1; i >= 0; i -= 1) {
    const m = messages.value[i]
    if (m.body?.trim() && (!custId || m.sender_user_id === custId)) {
      return m.body.trim()
    }
  }
  return activeRow.value?.last_message?.body?.trim() || ''
}

function openCreateCaseModal() {
  caseFormError.value = ''
  const latestMsg = latestCustomerMessageText()
  caseForm.subject = `Support chat — ${activeCustomerName.value}`
  caseForm.description = latestMsg
  caseForm.category = 'other'
  caseForm.priority = 'normal'
  showCreateCaseModal.value = true
}

async function submitCreateCase() {
  if (!caseForm.subject.trim()) return
  creatingCase.value = true
  caseFormError.value = ''
  try {
    const row = activeRow.value
    const { data } = await supportCsApi.createCase({
      subject: caseForm.subject.trim(),
      description: caseForm.description.trim() || undefined,
      channel: 'chat',
      category: caseForm.category,
      priority: caseForm.priority,
      customer_user_id: activeCustomerUserId.value ?? undefined,
      customer_name: row ? customerDisplayName(row) : undefined,
      customer_phone: row?.customer?.phone_number || undefined,
      assign_to_me: true,
    })
    createdCase.value = data
    showCreateCaseModal.value = false
  } catch (e) {
    caseFormError.value = formatApiError(e, 'Could not create case')
  } finally {
    creatingCase.value = false
  }
}

watch(activeId, (nextId) => {
  stopRealtime()
  messages.value = []
  msgError.value = ''
  if (!nextId) return
  void loadMessages().then(() => {
    if (activeId.value === nextId) {
      startRealtimeForActiveThread()
    }
  })
})

onMounted(() => {
  void load()
  void loadTeamDirectory()
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange)
  }
})

onUnmounted(() => {
  stopRealtime()
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }
})
</script>
