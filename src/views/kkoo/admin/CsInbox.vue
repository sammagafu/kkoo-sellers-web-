<template>
  <VerticalLayout class="cs-inbox-page">
    <div class="kkoo-toolbar-bar mb-3 cs-inbox-toolbar">
      <div class="d-flex align-items-center flex-wrap gap-2">
        <h4 class="mb-0 fw-bold">Support Inbox</h4>
        <b-badge variant="secondary" pill>{{ `${rows.length} threads` }}</b-badge>
      </div>
      <div class="d-flex flex-wrap align-items-center gap-2 cs-inbox-toolbar__controls">
        <b-form-input
          v-model.number="customerId"
          type="number"
          min="1"
          size="sm"
          placeholder="Customer ID"
          class="cs-inbox-toolbar__id-input"
          aria-label="Open by customer user ID"
        />
        <b-button variant="primary" size="sm" :disabled="!customerId || opening" @click="openChat">
          {{ opening ? 'Opening…' : 'Open' }}
        </b-button>
        <b-form-checkbox v-model="mineOnly" switch class="mb-0" @change="() => load()">
          Mine
        </b-form-checkbox>
        <b-button variant="outline-secondary" size="sm" :disabled="loading" @click="() => load()">
          Refresh
        </b-button>
      </div>
    </div>

    <b-alert :model-value="Boolean(error)" variant="danger" dismissible class="mb-3" @dismissed="error = ''">
      {{ error }}
    </b-alert>
    <b-alert :model-value="Boolean(ok)" variant="success" dismissible class="mb-3" @dismissed="ok = ''">
      {{ ok }}
    </b-alert>
    <b-alert
      :model-value="Boolean(createdCase)"
      variant="success"
      dismissible
      class="mb-3"
      @dismissed="createdCase = null"
    >
      <div v-if="createdCase" class="d-flex flex-wrap align-items-center justify-content-between gap-2 w-100">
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

    <!-- Responsive Master-Detail (Mobile) / Split-Pane (Desktop) -->
    <div class="cs-inbox-split" :class="{ 'cs-inbox-split--in-thread': Boolean(activeId) }">
      <!-- Left: Paginated Thread List -->
      <b-card no-body class="cs-inbox-list-card mb-0" :class="{ 'is-hidden-mobile': Boolean(activeId) }">
        <div v-if="loading && !rows.length" class="py-5 text-center text-muted">
          <b-spinner small class="me-2" />
          Loading support conversations…
        </div>
        <div v-else-if="!rows.length" class="text-muted text-center py-4 px-3">
          No support conversations yet.
        </div>
        <template v-else>
          <div class="table-responsive">
            <table class="table table-sm table-striped table-hover align-middle mb-0 cs-inbox-table">
              <thead>
                <tr>
                  <th style="min-width: 11rem">Customer</th>
                  <th style="min-width: 12rem">Last message</th>
                  <th style="min-width: 7.5rem">Updated</th>
                  <th style="min-width: 7rem" />
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in pagedRows"
                  :key="row.id"
                  :class="{ 'cs-row-active': row.id === activeId }"
                  @click="selectThread(row.id)"
                >
                  <td>
                    <div class="fw-bold">{{ customerDisplayName(row) }}</div>
                    <div class="small text-muted">{{ customerSubline(row) }}</div>
                  </td>
                  <td>
                    <div v-if="row.last_message?.body" class="small text-truncate" style="max-width: 16rem">
                      <span class="text-muted fw-semibold me-1">{{ lastMessageSenderLabel(row) }}:</span>
                      <span>{{ row.last_message.body }}</span>
                    </div>
                    <span v-else class="small text-muted">—</span>
                  </td>
                  <td>
                    <span class="small text-muted text-nowrap">
                      {{ formatWhen(row.updated_at || row.last_message?.created_at) }}
                    </span>
                  </td>
                  <td>
                    <div class="d-flex justify-content-end gap-1" @click.stop>
                      <b-button size="sm" variant="outline-primary" @click="join(row.id)">Join</b-button>
                      <b-button size="sm" variant="outline-secondary" @click="selectThread(row.id)">Chat</b-button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-if="rows.length > threadPerPage" class="d-flex justify-content-end p-2 border-top">
            <b-pagination
              v-model="threadPage"
              :total-rows="rows.length"
              :per-page="threadPerPage"
              size="sm"
              class="mb-0"
            />
          </div>
        </template>
      </b-card>

      <!-- Right: Responsive Active Support Chat Pane -->
      <b-card no-body class="cs-inbox-chat-card mb-0" :class="{ 'is-hidden-mobile': !activeId }">
        <div v-if="activeId" class="cs-chat-pane">
          <header class="cs-chat-pane__head">
            <div class="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
              <b-button
                size="sm"
                variant="outline-secondary"
                class="d-lg-none flex-shrink-0"
                aria-label="Back to thread list"
                @click="activeId = null"
              >
                ← Inbox
              </b-button>
              <div class="min-w-0">
                <div class="fw-bold d-flex align-items-center gap-2 flex-wrap">
                  <span class="text-truncate">{{ activeCustomerName }}</span>
                  <span class="text-muted small fw-normal">#{{ activeId }}</span>
                  <b-badge :variant="streamStatus === 'live' ? 'success' : 'secondary'" pill>
                    {{ streamStatus === 'live' ? 'Live' : 'Auto-refresh' }}
                  </b-badge>
                </div>
                <div v-if="activeCustomerContact" class="small text-muted text-truncate">
                  {{ activeCustomerContact }}
                </div>
              </div>
            </div>
            <div class="d-flex flex-wrap gap-2 flex-shrink-0">
              <b-button size="sm" variant="outline-success" @click="openCreateCaseModal">
                Create case
              </b-button>
              <b-button size="sm" variant="outline-primary" @click="join(activeId)">
                Join
              </b-button>
            </div>
          </header>

          <b-alert v-if="msgError" :model-value="true" variant="danger" class="mx-3 mt-2 mb-0">
            {{ msgError }}
          </b-alert>

          <div ref="messagesContainer" class="cs-chat-pane__messages">
            <div
              v-for="m in messages"
              :key="m.id"
              class="d-flex flex-column"
              :class="isCustomerSender(m.sender_user_id) ? 'align-items-start' : 'align-items-end'"
            >
              <div
                class="cs-chat-bubble"
                :class="isCustomerSender(m.sender_user_id) ? 'cs-chat-bubble--customer' : 'cs-chat-bubble--agent'"
              >
                <div class="cs-chat-bubble__meta">
                  <strong>{{ messageSenderLabel(m) }}</strong>
                  <span> · {{ formatWhen(m.created_at) }}</span>
                </div>
                <div class="cs-chat-bubble__body">{{ m.body }}</div>
              </div>
            </div>
            <div v-if="!messages.length" class="text-muted small text-center my-auto py-4">
              No messages yet.
            </div>
          </div>

          <form class="cs-chat-pane__composer" @submit.prevent="send">
            <input
              v-model="draft"
              type="text"
              enterkeyhint="send"
              autocomplete="off"
              placeholder="Reply as Customer Care…"
              class="cs-chat-pane__input"
            />
            <b-button type="submit" variant="primary" :disabled="!draft.trim() || sending" class="flex-shrink-0">
              {{ sending ? '…' : 'Send' }}
            </b-button>
          </form>
        </div>

        <div v-else class="cs-chat-empty">
          <p class="fw-bold mb-1">Select a customer thread</p>
          <p class="text-muted small mb-0">
            Click any row on the left to inspect messages, reply in real time, or log a tracked Support Case.
          </p>
        </div>
      </b-card>
    </div>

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
const threadPage = ref(1)
const threadPerPage = 10
const pagedRows = computed(() => {
  const start = (threadPage.value - 1) * threadPerPage
  return rows.value.slice(start, start + threadPerPage)
})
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

<style scoped>
.cs-inbox-toolbar {
  gap: 0.75rem;
}

.cs-inbox-toolbar__controls {
  justify-content: flex-end;
}

.cs-inbox-toolbar__id-input {
  width: 8.5rem;
  font-size: 1rem;
}

.cs-inbox-split {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
  align-items: start;
}

@media (min-width: 992px) {
  .cs-inbox-split {
    grid-template-columns: minmax(22rem, 1.15fr) minmax(24rem, 1fr);
  }
}

@media (max-width: 991.98px) {
  .is-hidden-mobile {
    display: none !important;
  }

  .cs-inbox-toolbar__controls {
    width: 100%;
    justify-content: flex-start;
  }

  .cs-inbox-toolbar__id-input {
    flex: 1 1 7.5rem;
    min-width: 0;
  }
}

.cs-inbox-list-card,
.cs-inbox-chat-card {
  overflow: hidden;
}

.cs-inbox-table tbody tr {
  cursor: pointer;
}

.cs-inbox-table tr.cs-row-active > td {
  background: rgba(92, 48, 143, 0.1) !important;
}

:global(html[data-bs-theme='dark']) .cs-inbox-table tr.cs-row-active > td {
  background: rgba(212, 180, 247, 0.16) !important;
}

.cs-chat-pane {
  display: flex;
  flex-direction: column;
  height: calc(100dvh - 13.5rem);
  min-height: 24rem;
  max-height: 46rem;
  overflow: hidden;
  border-radius: inherit;
}

@media (max-width: 991.98px) {
  .cs-chat-pane {
    height: calc(100dvh - 11.5rem - env(safe-area-inset-bottom, 0px));
    min-height: 20rem;
    max-height: none;
  }
}

.cs-chat-pane__head {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  padding: 0.85rem 1rem;
  border-bottom: 1px solid var(--bs-border-color, rgba(26, 20, 35, 0.12));
  background: var(--bs-card-bg, #ffffff);
}

.cs-chat-pane__messages {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  background: var(--bs-tertiary-bg, #f7f5fa);
}

.cs-chat-bubble {
  max-width: min(88%, 34rem);
  padding: 0.65rem 0.9rem;
  border-radius: 1rem;
  font-size: 0.9375rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.cs-chat-bubble--customer {
  background: var(--bs-card-bg, #ffffff);
  color: var(--bs-body-color, #1a1423);
  border: 1px solid var(--bs-border-color, rgba(26, 20, 35, 0.12));
  border-bottom-left-radius: 0.3rem;
}

.cs-chat-bubble--agent {
  background: #5c308f;
  color: #ffffff;
  border-bottom-right-radius: 0.3rem;
}

:global(html[data-bs-theme='dark']) .cs-chat-bubble--agent {
  background: #7c4db8;
  color: #ffffff;
}

.cs-chat-bubble__meta {
  font-size: 0.75rem;
  line-height: 1.3;
  opacity: 0.8;
  margin-bottom: 0.2rem;
}

.cs-chat-bubble__body {
  white-space: pre-wrap;
}

.cs-chat-pane__composer {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--bs-border-color, rgba(26, 20, 35, 0.12));
  background: var(--bs-card-bg, #ffffff);
}

.cs-chat-pane__input {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 1rem;
  line-height: 1.4;
  padding: 0.55rem 0.85rem;
  border-radius: 0.625rem;
  border: 1px solid var(--bs-border-color, rgba(26, 20, 35, 0.2));
  background: var(--bs-body-bg, #ffffff);
  color: var(--bs-body-color, #1a1423);
}

.cs-chat-pane__input:focus {
  outline: 2px solid rgba(92, 48, 143, 0.35);
  border-color: #5c308f;
}

.cs-chat-empty {
  min-height: 22rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 2rem 1.5rem;
}
</style>
