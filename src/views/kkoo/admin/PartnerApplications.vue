<template>
  <VerticalLayout>
    <b-card title="Partner applications">
      <p class="text-muted mb-3">
        Review B2B partner signup requests. Approving creates an active partner record for OAuth keys.
      </p>

      <div class="d-flex flex-wrap gap-2 mb-3">
        <b-form-select v-model="status" :options="statusOptions" style="max-width: 12rem" @change="load" />
        <b-button variant="outline-secondary" size="sm" :disabled="loading" @click="load">Refresh</b-button>
      </div>

      <b-alert v-if="error" variant="danger" show dismissible @dismissed="error = ''">{{ error }}</b-alert>
      <b-alert v-if="ok" variant="success" show dismissible @dismissed="ok = ''">{{ ok }}</b-alert>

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
                  <b-button size="sm" variant="success" class="me-1" @click="review(app, 'approved')">
                    Approve
                  </b-button>
                  <b-button size="sm" variant="outline-danger" @click="review(app, 'rejected')">
                    Reject
                  </b-button>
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
  </VerticalLayout>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import { partnersAdminApi, type PartnerApplication } from '@/api/partners'
import { formatApiError } from '@/utils/formatApiError'

const apps = ref<PartnerApplication[]>([])
const loading = ref(false)
const error = ref('')
const ok = ref('')
const status = ref('pending')
const statusOptions = [
  { value: '', text: 'All' },
  { value: 'pending', text: 'Pending' },
  { value: 'approved', text: 'Approved' },
  { value: 'rejected', text: 'Rejected' },
]

function badgeClass(s?: string) {
  if (s === 'approved') return 'text-bg-success'
  if (s === 'rejected') return 'text-bg-danger'
  return 'text-bg-warning'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await partnersAdminApi.listApplications(status.value || undefined)
    apps.value = data.results ?? []
    // #region agent log
    fetch('http://127.0.0.1:7341/ingest/d6016639-adb1-4fa0-8910-fd9cfc8e3514',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c93954'},body:JSON.stringify({sessionId:'c93954',runId:'phase-b',hypothesisId:'H2',location:'PartnerApplications.vue:load',message:'partner apps loaded',data:{status:status.value,rows:apps.value.length},timestamp:Date.now()})}).catch(()=>{})
    // #endregion
  } catch (e) {
    // #region agent log
    fetch('http://127.0.0.1:7341/ingest/d6016639-adb1-4fa0-8910-fd9cfc8e3514',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c93954'},body:JSON.stringify({sessionId:'c93954',runId:'phase-b',hypothesisId:'H2',location:'PartnerApplications.vue:load',message:'partner apps load failed',data:{err:formatApiError(e,'fail')},timestamp:Date.now()})}).catch(()=>{})
    // #endregion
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
  try {
    await partnersAdminApi.reviewApplication(app.uuid || String(app.id), {
      status: next,
      review_notes: notes,
    })
    ok.value = next === 'approved' ? 'Partner approved' : 'Application rejected'
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Review failed')
  }
}

onMounted(load)
</script>
