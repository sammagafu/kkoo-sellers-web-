<template>
  <VerticalLayout>
    <b-card title="Automations">
      <p class="text-muted">
        Notify buyers who left items in the cart (WhatsApp, marketing opt-in required). Sync follow-ups first if the list looks stale.
      </p>
      <div class="d-flex flex-wrap gap-2 mb-3">
        <b-button variant="outline-primary" size="sm" :disabled="busy === 'sync'" @click="syncFollowUps">
          {{ busy === 'sync' ? 'Syncing…' : 'Sync follow-ups' }}
        </b-button>
        <b-button variant="primary" size="sm" :disabled="busy === 'notify'" @click="notifyCarts">
          {{ busy === 'notify' ? 'Sending…' : 'Notify abandoned carts' }}
        </b-button>
        <b-button variant="outline-secondary" size="sm" :to="{ name: 'seller.follow-ups' }">Open follow-ups</b-button>
        <b-button variant="outline-secondary" size="sm" :to="{ name: 'seller.promotions' }">Shop offers</b-button>
      </div>
      <p v-if="summary" class="small mb-0">{{ summary }}</p>
      <p v-if="error" class="text-danger mb-0">{{ error }}</p>
    </b-card>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import { ref } from 'vue'
import { followUpsSellerApi } from '@/api/followUps'
import { automationsSellerApi } from '@/api/automations'

const busy = ref<'sync' | 'notify' | ''>('')
const summary = ref('')
const error = ref('')

async function syncFollowUps() {
  busy.value = 'sync'
  error.value = ''
  summary.value = ''
  try {
    const { data } = await followUpsSellerApi.sync()
    summary.value = `Synced follow-ups (created ${data.created ?? 0}, updated ${data.updated ?? 0}).`
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Sync failed'
  } finally {
    busy.value = ''
  }
}

async function notifyCarts() {
  busy.value = 'notify'
  error.value = ''
  summary.value = ''
  try {
    const { data } = await automationsSellerApi.notifyAbandonedCarts({ limit: 50 })
    const r = data.result || {}
    summary.value = `WhatsApp: considered ${r.considered ?? 0}, sent ${r.sent ?? 0}, skipped ${r.skipped ?? 0}, failed ${r.failed ?? 0}.`
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Notify failed'
  } finally {
    busy.value = ''
  }
}
</script>
