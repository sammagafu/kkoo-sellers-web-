<template>
  <VerticalLayout>
    <b-card title="Partner applications">
      <p class="text-muted mb-3">
        Review business partner signup requests. Approving creates an active partner record and issues initial API credentials.
      </p>

      <div class="d-flex flex-wrap gap-2 mb-3">
        <b-form-select v-model="status" :options="statusOptions" style="max-width: 12rem" @change="load" />
        <b-button variant="outline-secondary" size="sm" :disabled="loading" @click="load">Refresh</b-button>
      </div>

      <b-alert v-if="error" variant="danger" show dismissible @dismissed="error = ''">{{ error }}</b-alert>
      <b-alert v-if="ok" variant="success" show dismissible @dismissed="ok = ''">{{ ok }}</b-alert>

      <div
        v-if="revealedCredentials"
        class="alert alert-warning border border-warning-subtle shadow-sm mb-3"
        role="alert"
      >
        <div class="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-2">
          <div>
            <h6 class="alert-heading mb-1 d-flex flex-wrap align-items-center gap-2">
              <span>
                {{
                  revealedCredentials.source === 'approved'
                    ? 'Partner approved — API credentials'
                    : 'New partner API key issued'
                }}
              </span>
              <span class="badge text-bg-dark">{{ revealedCredentials.companyName }}</span>
              <span class="badge" :class="envBadgeClass(revealedCredentials.credentials.environment)">
                {{ revealedCredentials.credentials.environment }}
              </span>
            </h6>
            <p class="small mb-0 fw-semibold">
              {{
                revealedCredentials.credentials.warning ||
                'Store client_secret securely — it is shown only once.'
              }}
            </p>
          </div>
          <b-button
            size="sm"
            variant="outline-dark"
            @click="revealedCredentials = null"
          >
            Dismiss
          </b-button>
        </div>

        <div class="row g-2 mt-1">
          <div class="col-md-6">
            <label class="form-label small fw-semibold mb-1">
              Client ID (<code>X-Partner-Id</code>)
            </label>
            <div class="input-group input-group-sm">
              <input
                type="text"
                class="form-control font-monospace bg-body"
                :value="revealedCredentials.credentials.client_id"
                readonly
              />
              <b-button
                variant="dark"
                size="sm"
                @click="copyValue(revealedCredentials.credentials.client_id, 'client_id')"
              >
                {{ copiedField === 'client_id' ? 'Copied!' : 'Copy' }}
              </b-button>
            </div>
          </div>

          <div class="col-md-6">
            <label class="form-label small fw-semibold mb-1">
              Client Secret (<code>X-Partner-Secret</code>)
            </label>
            <div class="input-group input-group-sm">
              <input
                type="text"
                class="form-control font-monospace bg-body"
                :value="revealedCredentials.credentials.client_secret"
                readonly
              />
              <b-button
                variant="dark"
                size="sm"
                @click="copyValue(revealedCredentials.credentials.client_secret, 'client_secret')"
              >
                {{ copiedField === 'client_secret' ? 'Copied!' : 'Copy' }}
              </b-button>
            </div>
          </div>
        </div>

        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
          <div class="small">
            <span class="fw-semibold me-1">Scopes:</span>
            <template v-if="revealedCredentials.credentials.scopes?.length">
              <span
                v-for="scope in revealedCredentials.credentials.scopes"
                :key="scope"
                class="badge text-bg-secondary me-1"
              >
                {{ scope }}
              </span>
            </template>
            <span v-else class="text-muted">—</span>
          </div>
          <b-button
            size="sm"
            variant="outline-dark"
            @click="copyHeaders(revealedCredentials.credentials)"
          >
            {{ copiedField === 'headers' ? 'Headers copied!' : 'Copy headers' }}
          </b-button>
        </div>
      </div>

      <div v-if="loading" class="text-muted py-4">Loading…</div>
      <div v-else class="table-responsive">
        <table class="table table-sm align-middle">
          <thead>
            <tr>
              <th>Company</th>
              <th>Contact</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="app in apps" :key="app.id">
              <td>
                <div class="fw-semibold">{{ app.company_name }}</div>
                <div class="small text-muted">{{ app.country || '—' }} · {{ app.website || 'no site' }}</div>
                <div v-if="app.use_case" class="small text-muted mt-1">{{ app.use_case }}</div>
              </td>
              <td>
                <div>{{ app.contact_name }}</div>
                <div class="small text-muted">{{ app.contact_email }}</div>
                <div class="small text-muted">{{ app.contact_phone || '—' }}</div>
              </td>
              <td>
                <span class="badge" :class="badgeClass(app.status)">{{ app.status }}</span>
                <div v-if="app.review_notes" class="small text-muted mt-1">{{ app.review_notes }}</div>
              </td>
              <td class="text-end text-nowrap">
                <template v-if="app.status === 'pending'">
                  <b-button
                    size="sm"
                    variant="success"
                    class="me-1"
                    :disabled="reviewingId === app.id"
                    @click="review(app, 'approved')"
                  >
                    {{ reviewingId === app.id ? 'Saving…' : 'Approve' }}
                  </b-button>
                  <b-button
                    size="sm"
                    variant="outline-danger"
                    :disabled="reviewingId === app.id"
                    @click="review(app, 'rejected')"
                  >
                    Reject
                  </b-button>
                </template>
                <template v-else-if="app.status === 'approved' && app.partner_id">
                  <b-button
                    size="sm"
                    variant="outline-primary"
                    :disabled="issuingKey"
                    @click="openIssueKeyModal(app)"
                  >
                    Issue New API Key
                  </b-button>
                  <div v-if="app.uuid" class="small text-muted mt-1">{{ app.uuid }}</div>
                </template>
                <span v-else class="small text-muted">{{ app.uuid }}</span>
              </td>
            </tr>
            <tr v-if="!apps.length">
              <td colspan="4" class="text-muted text-center py-4">No applications.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </b-card>

    <b-modal
      v-model="showIssueKeyModal"
      :title="issueTarget ? `Issue API key — ${issueTarget.company_name}` : 'Issue API key'"
      hide-footer
      @hidden="resetIssueForm"
    >
      <b-form @submit.prevent="submitIssueKey">
        <b-form-group label="Environment" class="mb-3">
          <b-form-select v-model="issueForm.environment" :options="environmentOptions" required />
        </b-form-group>

        <b-form-group label="Label (optional)" class="mb-3">
          <b-form-input
            v-model="issueForm.label"
            placeholder="e.g. Production key"
          />
        </b-form-group>

        <b-form-group
          label="Scopes override (optional, comma-separated)"
          description="Leave blank to use the partner's approved scopes."
          class="mb-3"
        >
          <b-form-input
            v-model="issueForm.scopes"
            placeholder="e.g. catalog:read, orders:write"
          />
        </b-form-group>

        <b-form-group
          label="Rate limit per minute (optional)"
          description="Leave blank for the default environment rate limit."
          class="mb-3"
        >
          <b-form-input
            v-model="issueForm.rateLimitPerMin"
            type="number"
            min="1"
            placeholder="Default"
          />
        </b-form-group>

        <b-alert v-if="issueError" variant="danger" show class="mb-3">{{ issueError }}</b-alert>

        <div class="d-flex justify-content-end gap-2">
          <b-button
            variant="outline-secondary"
            :disabled="issuingKey"
            @click="showIssueKeyModal = false"
          >
            Cancel
          </b-button>
          <b-button type="submit" variant="primary" :disabled="issuingKey">
            {{ issuingKey ? 'Issuing…' : 'Issue API Key' }}
          </b-button>
        </div>
      </b-form>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import {
  partnersAdminApi,
  type CreatePartnerApiKeyPayload,
  type PartnerApiCredentials,
  type PartnerApplication,
} from '@/api/partners'
import { formatApiError } from '@/utils/formatApiError'

type RevealedCredentials = {
  companyName: string
  source: 'approved' | 'issued'
  credentials: PartnerApiCredentials
}

const apps = ref<PartnerApplication[]>([])
const loading = ref(false)
const reviewingId = ref<number | null>(null)
const error = ref('')
const ok = ref('')
const status = ref('pending')
const statusOptions = [
  { value: '', text: 'All' },
  { value: 'pending', text: 'Pending' },
  { value: 'approved', text: 'Approved' },
  { value: 'rejected', text: 'Rejected' },
]

const environmentOptions = [
  { value: 'production', text: 'Production' },
  { value: 'sandbox', text: 'Sandbox' },
]

const revealedCredentials = ref<RevealedCredentials | null>(null)
const copiedField = ref<'client_id' | 'client_secret' | 'headers' | ''>('')
let copyResetTimer: ReturnType<typeof setTimeout> | null = null

const showIssueKeyModal = ref(false)
const issueTarget = ref<PartnerApplication | null>(null)
const issuingKey = ref(false)
const issueError = ref('')
const issueForm = ref<{
  environment: 'production' | 'sandbox'
  label: string
  scopes: string
  rateLimitPerMin: string
}>({
  environment: 'production',
  label: '',
  scopes: '',
  rateLimitPerMin: '',
})

function badgeClass(s?: string) {
  if (s === 'approved') return 'text-bg-success'
  if (s === 'rejected') return 'text-bg-danger'
  return 'text-bg-warning'
}

function envBadgeClass(env?: string) {
  return env === 'production' ? 'text-bg-primary' : 'text-bg-info'
}

async function copyValue(value: string, field: 'client_id' | 'client_secret' | 'headers') {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = value
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    copiedField.value = field
    if (copyResetTimer) clearTimeout(copyResetTimer)
    copyResetTimer = setTimeout(() => {
      copiedField.value = ''
    }, 2000)
  } catch {
    error.value = 'Could not copy to clipboard — please copy the value manually.'
  }
}

function copyHeaders(creds: PartnerApiCredentials) {
  return copyValue(
    `X-Partner-Id: ${creds.client_id}\nX-Partner-Secret: ${creds.client_secret}`,
    'headers',
  )
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await partnersAdminApi.listApplications(status.value || undefined)
    apps.value = data.results ?? []
  } catch (e) {
    error.value = formatApiError(e, 'Could not load applications')
  } finally {
    loading.value = false
  }
}

async function review(app: PartnerApplication, next: 'approved' | 'rejected') {
  const notes = window.prompt(next === 'approved' ? 'Approval notes (optional)' : 'Rejection reason', '') ?? ''
  if (next === 'rejected' && !notes.trim()) return
  error.value = ''
  ok.value = ''
  reviewingId.value = app.id
  try {
    const { data } = await partnersAdminApi.reviewApplication(app.uuid || String(app.id), {
      status: next,
      review_notes: notes,
    })
    if (next === 'approved' && data?.api_credentials) {
      revealedCredentials.value = {
        companyName: data.partner?.company_name || app.company_name,
        source: 'approved',
        credentials: data.api_credentials,
      }
      copiedField.value = ''
    }
    ok.value = next === 'approved' ? 'Partner approved' : 'Application rejected'
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Review failed')
  } finally {
    reviewingId.value = null
  }
}

function openIssueKeyModal(app: PartnerApplication) {
  issueTarget.value = app
  issueError.value = ''
  issueForm.value = {
    environment: 'production',
    label: '',
    scopes: '',
    rateLimitPerMin: '',
  }
  showIssueKeyModal.value = true
}

function resetIssueForm() {
  issueTarget.value = null
  issueError.value = ''
}

async function submitIssueKey() {
  if (!issueTarget.value?.partner_id) return
  issuingKey.value = true
  issueError.value = ''
  error.value = ''
  ok.value = ''
  try {
    const payload: CreatePartnerApiKeyPayload = {
      environment: issueForm.value.environment,
    }
    const label = issueForm.value.label.trim()
    if (label) payload.label = label
    const scopes = issueForm.value.scopes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (scopes.length) payload.scopes = scopes
    const rateLimit = Number(issueForm.value.rateLimitPerMin)
    if (Number.isFinite(rateLimit) && rateLimit > 0) {
      payload.rate_limit_per_min = Math.floor(rateLimit)
    }

    const companyName = issueTarget.value.company_name
    const { data } = await partnersAdminApi.createApiKey(issueTarget.value.partner_id, payload)
    revealedCredentials.value = {
      companyName,
      source: 'issued',
      credentials: data,
    }
    copiedField.value = ''
    ok.value = `New ${data.environment} API key issued for ${companyName}`
    showIssueKeyModal.value = false
  } catch (e) {
    issueError.value = formatApiError(e, 'Failed to issue API key')
  } finally {
    issuingKey.value = false
  }
}

onMounted(load)
</script>
