<template>
  <VerticalLayout>
    <b-card title="CRM Dashboard">
      <div class="d-flex flex-wrap gap-2 mb-3">
        <b-button variant="success" size="sm" :to="{ name: 'seller.pos' }">Point of Sale</b-button>
        <b-button variant="outline-success" size="sm" :to="{ name: 'seller.crm.whatsapp' }">{{ t('sellerCrmWhatsapp.title') }}</b-button>
        <b-button variant="outline-primary" size="sm" :to="{ name: 'seller.crm.customers' }">{{ t('sellerCrmWhatsapp.customers') }}</b-button>
        <b-button variant="outline-warning" size="sm" :to="{ name: 'seller.follow-ups' }">Follow-ups</b-button>
        <b-button variant="outline-secondary" size="sm" :to="{ name: 'seller.crm.business' }">Locations</b-button>
      </div>
      <div class="d-flex flex-wrap align-items-center gap-3 mb-3">
        <span class="text-muted">Period:</span>
        <b-form-select v-model="period" :options="periodOptions" value-field="value" text-field="text" size="sm" class="w-auto" @change="load" />
      </div>
      <b-alert v-if="error" variant="danger" show>{{ error }}</b-alert>
      <template v-if="loading"><p class="text-muted">Loading…</p></template>
      <template v-else-if="dashboard">
        <b-row>
          <b-col md="3"><b-card class="bg-primary text-white mb-3"><h6 class="text-white-50">Cash in</h6><h4>{{ formatCurrency(dashboard.cash_in ?? dashboard.today_invoices_total ?? dashboard.todays_sales) }}</h4></b-card></b-col>
          <b-col md="3"><b-card class="bg-secondary text-white mb-3"><h6 class="text-white-50">Cash out</h6><h4>{{ formatCurrency(dashboard.cash_out) }}</h4></b-card></b-col>
          <b-col md="3"><b-card class="bg-info text-white mb-3"><h6 class="text-white-50">Cash balance</h6><h4>{{ formatCurrency(dashboard.cash_balance) }}</h4></b-card></b-col>
          <b-col md="3"><b-card class="bg-warning text-dark mb-3"><h6>Low stock</h6><h4>{{ dashboard.low_stock_count ?? 0 }}</h4></b-card></b-col>
        </b-row>
        <b-row>
          <b-col md="3"><b-card class="mb-3"><h6 class="text-muted">Petty cash in</h6><h4>{{ formatCurrency(dashboard.petty_cash_in) }}</h4></b-card></b-col>
          <b-col md="3"><b-card class="mb-3"><h6 class="text-muted">Petty cash out</h6><h4>{{ formatCurrency(dashboard.petty_cash_out) }}</h4></b-card></b-col>
        </b-row>
        <p v-if="apiUnavailable" class="text-muted small">CRM not connected.</p>
      </template>
      <div v-else-if="!loading && !error" class="text-center py-4"><p class="text-muted">No dashboard data.</p><b-button variant="outline-primary" @click="load">Retry</b-button></div>
    </b-card>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import { ref, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { crmApi } from '@/api'
import { useCrmWorkspace } from '@/composables/useCrmWorkspace'

const { t } = useI18n()

const { activeBusinessId, loadWorkspace } = useCrmWorkspace()

const periodOptions = [
  { value: 'today', text: 'Today' },
  { value: 'this_week', text: 'This week' },
  { value: 'this_month', text: 'This month' },
]
const period = ref<'today' | 'this_week' | 'this_month'>('today')

const loading = ref(false)
const error = ref('')
const dashboard = ref<Record<string, unknown> | null>(null)
const apiUnavailable = ref(false)

function formatCurrency(v: unknown): string {
  if (v == null || v === '') return '—'
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isNaN(n) ? '—' : new Intl.NumberFormat('en-TZ', { style: 'currency', currency: 'TZS', maximumFractionDigits: 0 }).format(n)
}

async function load() {
  loading.value = true
  error.value = ''
  dashboard.value = null
  apiUnavailable.value = false
  try {
    const bid = activeBusinessId.value ?? undefined
    const { data } = await crmApi.getDashboard({ business_id: bid, period: period.value })
    dashboard.value = (data ?? {}) as Record<string, unknown>
  } catch (e: unknown) {
    const err = e as { response?: { status?: number } }
    if (err.response?.status === 404 || err.response?.status === 501) {
      apiUnavailable.value = true
      dashboard.value = { cash_in: 0, cash_out: 0, cash_balance: 0, total_debt: 0, low_stock_count: 0, debts_overdue_count: 0 }
    } else {
      error.value = (e as { message?: string }).message ?? 'Failed to load dashboard'
    }
  } finally {
    loading.value = false
  }
}

watch(activeBusinessId, () => load())

onMounted(async () => {
  await loadWorkspace()
  load()
})
</script>
