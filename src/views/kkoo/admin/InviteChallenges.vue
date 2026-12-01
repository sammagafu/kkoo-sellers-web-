<template>
  <VerticalLayout>
    <b-card title="Invite challenges">
      <p class="text-muted mb-3">
        Timed invite contests. Users who hit the target referral count can claim the reward.
      </p>

      <div class="d-flex flex-wrap gap-2 mb-3">
        <b-button variant="primary" size="sm" @click="openCreate">Create challenge</b-button>
        <b-button variant="outline-secondary" size="sm" :disabled="loading" @click="load">Refresh</b-button>
      </div>

      <b-alert v-if="error" variant="danger" show dismissible @dismissed="error = ''">{{ error }}</b-alert>
      <b-alert v-if="ok" variant="success" show dismissible @dismissed="ok = ''">{{ ok }}</b-alert>

      <div v-if="loading" class="text-muted py-4">Loading…</div>
      <div v-else class="table-responsive">
        <table class="table table-sm align-middle">
          <thead>
            <tr>
              <th>Challenge</th>
              <th>Window</th>
              <th>Target</th>
              <th>Reward</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ch in challenges" :key="ch.id">
              <td>
                <div class="fw-semibold">{{ ch.title }}</div>
                <div class="small text-muted">#{{ ch.id }}</div>
              </td>
              <td class="small">
                {{ formatDate(ch.start_at) }} → {{ formatDate(ch.end_at) }}
              </td>
              <td>{{ ch.target_count }} invites</td>
              <td>{{ ch.reward_type }} · {{ ch.reward_value }}</td>
              <td>
                <span class="badge" :class="ch.is_active ? 'text-bg-success' : 'text-bg-secondary'">
                  {{ ch.is_active ? 'Active' : 'Off' }}
                </span>
              </td>
              <td class="text-end text-nowrap">
                <b-button size="sm" variant="outline-primary" class="me-1" @click="openEdit(ch)">Edit</b-button>
                <b-button size="sm" variant="outline-secondary" class="me-1" @click="showLeaderboard(ch)">
                  Board
                </b-button>
                <b-button
                  v-if="ch.is_active"
                  size="sm"
                  variant="outline-danger"
                  @click="deactivate(ch)"
                >
                  Deactivate
                </b-button>
              </td>
            </tr>
            <tr v-if="!challenges.length">
              <td colspan="6" class="text-muted text-center py-4">No challenges yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </b-card>

    <b-modal
      v-model="formOpen"
      :title="editingId ? 'Edit challenge' : 'Create challenge'"
      ok-title="Save"
      @ok.prevent="save"
    >
      <b-form-group label="Title">
        <b-form-input v-model="form.title" required />
      </b-form-group>
      <b-form-group label="Description">
        <b-form-textarea v-model="form.description" rows="2" />
      </b-form-group>
      <b-form-group label="Start (ISO or local datetime)">
        <b-form-input v-model="form.start_at" type="datetime-local" />
      </b-form-group>
      <b-form-group label="End">
        <b-form-input v-model="form.end_at" type="datetime-local" />
      </b-form-group>
      <b-form-group label="Target invite count">
        <b-form-input v-model.number="form.target_count" type="number" min="1" />
      </b-form-group>
      <b-form-group label="Reward type">
        <b-form-select v-model="form.reward_type" :options="rewardOptions" />
      </b-form-group>
      <b-form-group label="Reward value">
        <b-form-input v-model.number="form.reward_value" type="number" min="0" step="0.01" />
      </b-form-group>
      <b-form-checkbox v-if="editingId" v-model="form.is_active" switch>Active</b-form-checkbox>
    </b-modal>

    <b-modal v-model="boardOpen" title="Challenge leaderboard" ok-only ok-title="Close">
      <div v-if="boardLoading" class="text-muted">Loading…</div>
      <ul v-else-if="boardRows.length" class="list-unstyled mb-0">
        <li v-for="(row, i) in boardRows" :key="row.user_id" class="d-flex justify-content-between py-1 border-bottom">
          <span>#{{ i + 1 }} · user {{ row.user_id }} {{ row.display_name ? `(${row.display_name})` : '' }}</span>
          <strong>{{ row.invites_completed }} invites</strong>
        </li>
      </ul>
      <p v-else class="text-muted mb-0">No progress yet.</p>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import {
  adminCreateChallenge,
  adminDeleteChallenge,
  adminGetChallengeLeaderboard,
  adminListChallenges,
  adminPatchChallenge,
} from '@/api/inviteChallenges'
import type { InviteChallenge } from '@/types/inviteChallenges'
import { formatApiError } from '@/utils/formatApiError'

const challenges = ref<InviteChallenge[]>([])
const loading = ref(false)
const error = ref('')
const ok = ref('')
const formOpen = ref(false)
const editingId = ref<number | null>(null)
const form = ref({
  title: '',
  description: '',
  start_at: '',
  end_at: '',
  target_count: 3,
  reward_type: 'xp' as InviteChallenge['reward_type'],
  reward_value: 100,
  is_active: true,
})
const rewardOptions = [
  { value: 'xp', text: 'XP' },
  { value: 'wallet_credit', text: 'Wallet credit' },
  { value: 'discount_code', text: 'Discount code' },
]
const boardOpen = ref(false)
const boardLoading = ref(false)
const boardRows = ref<Array<{ user_id: number; display_name: string; invites_completed: number }>>([])

function formatDate(v?: string) {
  if (!v) return '—'
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString()
}

function toLocalInput(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fromLocalInput(local: string) {
  if (!local) return new Date().toISOString()
  return new Date(local).toISOString()
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    challenges.value = await adminListChallenges()
    // #region agent log
    fetch('http://127.0.0.1:7341/ingest/d6016639-adb1-4fa0-8910-fd9cfc8e3514',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c93954'},body:JSON.stringify({sessionId:'c93954',runId:'phase-b',hypothesisId:'H5',location:'InviteChallenges.vue:load',message:'invite challenges loaded',data:{rows:challenges.value.length},timestamp:Date.now()})}).catch(()=>{})
    // #endregion
  } catch (e) {
    // #region agent log
    fetch('http://127.0.0.1:7341/ingest/d6016639-adb1-4fa0-8910-fd9cfc8e3514',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c93954'},body:JSON.stringify({sessionId:'c93954',runId:'phase-b',hypothesisId:'H5',location:'InviteChallenges.vue:load',message:'invite challenges failed',data:{err:formatApiError(e,'fail')},timestamp:Date.now()})}).catch(()=>{})
    // #endregion
    error.value = formatApiError(e, 'Could not load challenges')
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  form.value = {
    title: '',
    description: '',
    start_at: toLocalInput(new Date().toISOString()),
    end_at: toLocalInput(new Date(Date.now() + 7 * 864e5).toISOString()),
    target_count: 3,
    reward_type: 'xp',
    reward_value: 100,
    is_active: true,
  }
  formOpen.value = true
}

function openEdit(ch: InviteChallenge) {
  editingId.value = ch.id
  form.value = {
    title: ch.title,
    description: ch.description || '',
    start_at: toLocalInput(ch.start_at),
    end_at: toLocalInput(ch.end_at),
    target_count: ch.target_count,
    reward_type: ch.reward_type,
    reward_value: ch.reward_value,
    is_active: ch.is_active,
  }
  formOpen.value = true
}

async function save() {
  error.value = ''
  ok.value = ''
  const payload = {
    title: form.value.title.trim(),
    description: form.value.description,
    start_at: fromLocalInput(form.value.start_at),
    end_at: fromLocalInput(form.value.end_at),
    target_count: form.value.target_count,
    reward_type: form.value.reward_type,
    reward_value: form.value.reward_value,
    ...(editingId.value ? { is_active: form.value.is_active } : {}),
  }
  try {
    if (editingId.value) {
      await adminPatchChallenge(editingId.value, payload)
      ok.value = 'Challenge updated'
    } else {
      await adminCreateChallenge(payload)
      ok.value = 'Challenge created'
    }
    formOpen.value = false
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Save failed')
  }
}

async function deactivate(ch: InviteChallenge) {
  if (!window.confirm(`Deactivate “${ch.title}”?`)) return
  error.value = ''
  ok.value = ''
  try {
    await adminDeleteChallenge(ch.id)
    ok.value = 'Challenge deactivated'
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Deactivate failed')
  }
}

async function showLeaderboard(ch: InviteChallenge) {
  boardOpen.value = true
  boardLoading.value = true
  boardRows.value = []
  try {
    boardRows.value = await adminGetChallengeLeaderboard(ch.id)
  } catch (e) {
    error.value = formatApiError(e, 'Leaderboard failed')
    boardOpen.value = false
  } finally {
    boardLoading.value = false
  }
}

onMounted(load)
</script>
