<template>
  <VerticalLayout>
    <b-card title="Wallets">
      <p class="text-muted mb-3">
        List buyer wallets, credit or deduct balance, and freeze accounts that need review.
      </p>

      <div class="d-flex flex-wrap gap-2 mb-3 align-items-center">
        <b-form-checkbox v-model="frozenOnly" switch @change="load">Frozen only</b-form-checkbox>
        <b-button variant="outline-secondary" size="sm" :disabled="loading" @click="load">Refresh</b-button>
        <span v-if="totalBalance != null" class="ms-auto small text-muted">
          Total balance: <strong>TZS {{ formatMoney(totalBalance) }}</strong>
        </span>
      </div>

      <b-alert v-if="error" variant="danger" show dismissible @dismissed="error = ''">{{ error }}</b-alert>
      <b-alert v-if="ok" variant="success" show dismissible @dismissed="ok = ''">{{ ok }}</b-alert>

      <div v-if="loading" class="text-muted py-4">Loading…</div>
      <div v-else class="table-responsive">
        <table class="table table-sm align-middle">
          <thead>
            <tr>
              <th>User</th>
              <th>Balance</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="w in wallets" :key="w.id">
              <td>
                <div class="fw-semibold">#{{ w.user_id }}</div>
                <div class="small text-muted">wallet {{ w.id }} · {{ w.currency || 'TZS' }}</div>
              </td>
              <td>{{ formatMoney(w.balance) }}</td>
              <td>
                <span v-if="w.is_frozen" class="badge text-bg-warning">Frozen</span>
                <span v-else class="badge text-bg-success">Active</span>
                <div v-if="w.freeze_reason" class="small text-muted mt-1">{{ w.freeze_reason }}</div>
              </td>
              <td class="text-end text-nowrap">
                <b-button size="sm" variant="outline-primary" class="me-1" @click="openCredit(w)">Credit</b-button>
                <b-button
                  size="sm"
                  :variant="w.is_frozen ? 'outline-success' : 'outline-warning'"
                  @click="toggleFreeze(w)"
                >
                  {{ w.is_frozen ? 'Unfreeze' : 'Freeze' }}
                </b-button>
              </td>
            </tr>
            <tr v-if="!wallets.length">
              <td colspan="4" class="text-muted text-center py-4">No wallets found.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="d-flex gap-2">
        <b-button size="sm" variant="outline-secondary" :disabled="page <= 1 || loading" @click="page -= 1; load()">
          Prev
        </b-button>
        <span class="small text-muted align-self-center">Page {{ page }} · {{ count }} total</span>
        <b-button
          size="sm"
          variant="outline-secondary"
          :disabled="loading || wallets.length < 30"
          @click="page += 1; load()"
        >
          Next
        </b-button>
      </div>
    </b-card>

    <b-modal v-model="creditOpen" title="Credit / deduct wallet" ok-title="Apply" @ok.prevent="submitCredit">
      <b-form-group label="User ID">
        <b-form-input v-model.number="creditForm.user_id" type="number" min="1" />
      </b-form-group>
      <b-form-group label="Amount (positive credit, negative deduct)">
        <b-form-input v-model.number="creditForm.amount" type="number" step="0.01" />
      </b-form-group>
      <b-form-group label="Reason">
        <b-form-input v-model="creditForm.reason" placeholder="Support adjustment" />
      </b-form-group>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import { adminCreditWallet, adminFreezeWallet, adminListWallets } from '@/api/wallet'
import type { KkooWallet } from '@/types/wallet'
import { formatApiError } from '@/utils/formatApiError'

const wallets = ref<KkooWallet[]>([])
const loading = ref(false)
const error = ref('')
const ok = ref('')
const page = ref(1)
const count = ref(0)
const totalBalance = ref<number | null>(null)
const frozenOnly = ref(false)
const creditOpen = ref(false)
const creditForm = ref({ user_id: 0, amount: 0, reason: '' })

function formatMoney(n: number) {
  return new Intl.NumberFormat('en-TZ', { maximumFractionDigits: 0 }).format(n || 0)
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const data = await adminListWallets({
      page: page.value,
      page_size: 30,
      ...(frozenOnly.value ? { frozen: 'true' } : {}),
    })
    wallets.value = data.results ?? []
    count.value = Number(data.count ?? data.total ?? wallets.value.length)
    totalBalance.value = data.total_balance ?? null
    // #region agent log
    fetch('http://127.0.0.1:7341/ingest/d6016639-adb1-4fa0-8910-fd9cfc8e3514',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c93954'},body:JSON.stringify({sessionId:'c93954',runId:'phase-b',hypothesisId:'H1',location:'Wallets.vue:load',message:'wallets loaded',data:{count:count.value,rows:wallets.value.length,frozenOnly:frozenOnly.value,hasTotalBalance:totalBalance.value!=null},timestamp:Date.now()})}).catch(()=>{})
    // #endregion
  } catch (e) {
    // #region agent log
    fetch('http://127.0.0.1:7341/ingest/d6016639-adb1-4fa0-8910-fd9cfc8e3514',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c93954'},body:JSON.stringify({sessionId:'c93954',runId:'phase-b',hypothesisId:'H1',location:'Wallets.vue:load',message:'wallets load failed',data:{err:formatApiError(e,'fail')},timestamp:Date.now()})}).catch(()=>{})
    // #endregion
    error.value = formatApiError(e, 'Could not load wallets')
  } finally {
    loading.value = false
  }
}

function openCredit(w: KkooWallet) {
  creditForm.value = { user_id: w.user_id, amount: 0, reason: '' }
  creditOpen.value = true
}

async function submitCredit() {
  error.value = ''
  ok.value = ''
  try {
    await adminCreditWallet({
      user_id: creditForm.value.user_id,
      amount: creditForm.value.amount,
      reason: creditForm.value.reason || undefined,
    })
    creditOpen.value = false
    ok.value = 'Wallet updated'
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Credit failed')
  }
}

async function toggleFreeze(w: KkooWallet) {
  const freeze = !w.is_frozen
  const reason = freeze ? window.prompt('Freeze reason', w.freeze_reason || 'Support hold') || '' : ''
  if (freeze && !reason.trim()) return
  error.value = ''
  ok.value = ''
  try {
    await adminFreezeWallet({ user_id: w.user_id, freeze, reason })
    ok.value = freeze ? 'Wallet frozen' : 'Wallet unfrozen'
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Freeze update failed')
  }
}

onMounted(load)
</script>
