<template>
  <VerticalLayout>
    <b-row>
      <b-col lg="8">
        <b-card title="Automations">
          <p class="text-muted">
            Manual staff triggers. Cron also runs these on a schedule (see AUTOMATIONS.md). Rules live in
            <code>marketing_automations</code>; this page runs the runner and abandoned-cart WhatsApp.
          </p>
          <div class="d-flex flex-wrap gap-2 mb-3">
            <b-button variant="success" size="sm" :disabled="busy" @click="notifyAbandoned">
              {{ busy === 'notify' ? 'Notifying…' : 'Notify abandoned carts' }}
            </b-button>
            <b-button variant="primary" size="sm" :disabled="busy" @click="runMarketing">
              {{ busy === 'marketing' ? 'Running…' : 'Run marketing automations' }}
            </b-button>
            <b-button variant="outline-secondary" size="sm" :to="{ name: 'admin.follow-ups' }">
              Open follow-ups
            </b-button>
            <b-button variant="outline-secondary" size="sm" :to="{ name: 'admin.ml-insights' }">
              Machine Learning Insights
            </b-button>
          </div>
          <p v-if="summary" class="small text-muted">{{ summary }}</p>
          <p v-if="error" class="text-danger">{{ error }}</p>
          <ul class="mb-0 text-muted small">
            <li>Abandoned-cart notify respects buyer WhatsApp marketing opt-in.</li>
            <li>Marketing runner handles win-back, birthday, purchase follow-up, and abandoned-cart rules.</li>
            <li>Delayed sends need the job worker running.</li>
          </ul>
        </b-card>
      </b-col>
    </b-row>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import { ref } from 'vue'
import { automationsAdminApi } from '@/api/automations'

const busy = ref<'' | 'notify' | 'marketing'>('')
const summary = ref('')
const error = ref('')

async function notifyAbandoned() {
  busy.value = 'notify'
  error.value = ''
  summary.value = ''
  try {
    const { data } = await automationsAdminApi.notifyAbandonedCarts({ limit: 100 })
    const r = data.result || {}
    summary.value = `Abandoned WA: considered ${r.considered ?? 0}, sent ${r.sent ?? 0}, skipped ${r.skipped ?? 0}, failed ${r.failed ?? 0}`
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Notify failed'
  } finally {
    busy.value = ''
  }
}

async function runMarketing() {
  busy.value = 'marketing'
  error.value = ''
  summary.value = ''
  try {
    const { data } = await automationsAdminApi.runMarketing({ limit: 50 })
    const r = data.result || {}
    summary.value = `Marketing: considered ${r.considered ?? 0}, queued ${r.queued ?? 0}, sent ${r.sent_direct ?? 0}, skipped ${r.skipped ?? 0}, failed ${r.failed ?? 0}`
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Run failed'
  } finally {
    busy.value = ''
  }
}
</script>
