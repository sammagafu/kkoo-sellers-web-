<template>
  <VerticalLayout>
    <b-card title="Support inbox">
      <p class="text-muted mb-3">
        Buyer support threads (`context_type=support`). Join a conversation, then reply in chat.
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
            <tr v-for="row in rows" :key="row.id">
              <td>
                <div class="fw-semibold">
                  {{ row.customer?.first_name || row.customer?.last_name
                    ? `${row.customer?.first_name || ''} ${row.customer?.last_name || ''}`.trim()
                    : `User #${row.context_id}` }}
                </div>
                <div class="small text-muted">{{ row.customer?.phone_number || `id ${row.context_id}` }}</div>
              </td>
              <td class="small">{{ row.last_message?.body || '—' }}</td>
              <td class="small text-muted">{{ formatWhen(row.updated_at || row.last_message?.created_at) }}</td>
              <td class="text-end text-nowrap">
                <b-button size="sm" variant="outline-primary" class="me-1" @click="join(row.id)">Join</b-button>
                <b-button size="sm" variant="outline-secondary" @click="activeId = row.id">View</b-button>
              </td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="4" class="text-muted text-center py-4">No support conversations yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </b-card>

    <b-card v-if="activeId" class="mt-3" :title="`Conversation #${activeId}`">
      <div class="d-flex gap-2 mb-3">
        <b-form-input v-model="draft" placeholder="Reply as Customer Care…" @keyup.enter="send" />
        <b-button variant="primary" :disabled="!draft.trim() || sending" @click="send">
          {{ sending ? '…' : 'Send' }}
        </b-button>
      </div>
      <div v-if="msgError" class="text-danger small mb-2">{{ msgError }}</div>
      <div class="border rounded p-2" style="max-height: 24rem; overflow: auto">
        <div v-for="m in messages" :key="m.id" class="mb-2">
          <div class="small text-muted">user {{ m.sender_user_id }} · {{ formatWhen(m.created_at) }}</div>
          <div>{{ m.body }}</div>
        </div>
        <div v-if="!messages.length" class="text-muted small">No messages.</div>
      </div>
    </b-card>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import { supportCsApi } from '@/api/supportCs'
import client from '@/api/client'
import { formatApiError } from '@/utils/formatApiError'

type Row = {
  id: number
  context_id: number
  customer?: { id: number; phone_number?: string; first_name?: string; last_name?: string }
  last_message?: { body?: string; created_at?: string; sender_user_id?: number }
  updated_at?: string
}

const rows = ref<Row[]>([])
const loading = ref(false)
const opening = ref(false)
const error = ref('')
const ok = ref('')
const mineOnly = ref(false)
const customerId = ref<number | null>(null)
const activeId = ref<number | null>(null)
const messages = ref<Array<{ id: number; body?: string; sender_user_id?: number; created_at?: string }>>([])
const draft = ref('')
const sending = ref(false)
const msgError = ref('')

function formatWhen(v?: string) {
  if (!v) return '—'
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString()
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await supportCsApi.listSupportChats({ mine: mineOnly.value, page_size: 50 })
    rows.value = data.results ?? []
  } catch (e) {
    error.value = formatApiError(e, 'Could not load inbox')
  } finally {
    loading.value = false
  }
}

async function openChat() {
  if (!customerId.value) return
  opening.value = true
  error.value = ''
  ok.value = ''
  try {
    const { data } = await supportCsApi.openSupportChat(customerId.value)
    ok.value = `Conversation #${data.id} ready`
    activeId.value = data.id
    await load()
    await loadMessages()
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
    activeId.value = id
    ok.value = `Joined conversation #${id}`
    await loadMessages()
  } catch (e) {
    error.value = formatApiError(e, 'Join failed')
  }
}

async function loadMessages() {
  if (!activeId.value) return
  msgError.value = ''
  try {
    const { data } = await client.get<{ results?: typeof messages.value }>(
      `/chat/conversations/${activeId.value}/messages/`,
    )
    messages.value = data.results ?? (Array.isArray(data) ? (data as typeof messages.value) : [])
  } catch (e) {
    msgError.value = formatApiError(e, 'Could not load messages')
  }
}

async function send() {
  if (!activeId.value || !draft.value.trim()) return
  sending.value = true
  msgError.value = ''
  try {
    await client.post(`/chat/conversations/${activeId.value}/messages/`, {
      body: draft.value.trim(),
      message_type: 'text',
    })
    draft.value = ''
    await loadMessages()
    await load()
  } catch (e) {
    msgError.value = formatApiError(e, 'Send failed')
  } finally {
    sending.value = false
  }
}

watch(activeId, () => {
  void loadMessages()
})

onMounted(load)
</script>
