<template>
  <VerticalLayout>
    <b-card>
      <div class="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-3">
        <div>
          <h1 class="h4 mb-1">{{ t('sellerCrmWhatsapp.title') }}</h1>
          <p class="text-muted mb-0">{{ t('sellerCrmWhatsapp.sub') }}</p>
        </div>
        <CrmCompanySwitcher />
      </div>

      <b-alert v-if="error" variant="danger" show>{{ error }}</b-alert>
      <b-alert v-if="info" variant="success" show>{{ info }}</b-alert>
      <p v-if="loading" class="text-muted">{{ t('common.loading') }}</p>

      <b-card class="mb-3" :class="platformReady || connected ? 'border-success' : 'border-warning'">
        <div class="d-flex align-items-start gap-2">
          <Icon
            :icon="platformReady || connected ? 'solar:check-circle-bold' : 'solar:hourglass-line-bold'"
            class="fs-3"
            :class="platformReady || connected ? 'text-success' : 'text-warning'"
          />
          <div>
            <h2 class="h6 mb-1">
              {{ platformReady || connected ? t('sellerCrmWhatsapp.kkooOn') : t('sellerCrmWhatsapp.kkooOff') }}
            </h2>
            <p class="text-muted small mb-0">
              {{ platformReady ? t('sellerCrmWhatsapp.kkooOnBody') : t('sellerCrmWhatsapp.kkooOff') }}
            </p>
          </div>
        </div>
      </b-card>

      <b-card class="mb-3">
        <h2 class="h6">{{ t('sellerCrmWhatsapp.stall') }}</h2>
        <p class="text-muted small">{{ t('sellerCrmWhatsapp.stallBody') }}</p>
        <div class="d-grid gap-2">
          <b-button
            variant="success"
            size="lg"
            :disabled="busy || !canCampaign"
            @click="runNewArrivals"
          >
            {{ t('sellerCrmWhatsapp.newArrivals') }}
          </b-button>
        </div>
        <b-button
          variant="link"
          class="px-0 mt-2"
          @click="showWrite = !showWrite"
        >
          {{ t('sellerCrmWhatsapp.writeOwn') }}
        </b-button>
        <div v-if="showWrite" class="mt-2">
          <b-form-textarea v-model="message" rows="3" :placeholder="t('sellerCrmWhatsapp.hint')" />
          <b-form-select v-model="segment" :options="segmentOptions" class="mt-2" />
          <b-button class="mt-2" variant="primary" :disabled="busy || !canCampaign" @click="runBroadcast">
            {{ t('sellerCrmWhatsapp.send') }}
          </b-button>
        </div>
      </b-card>

      <b-button variant="outline-secondary" :to="{ name: 'seller.crm.customers' }">
        {{ t('sellerCrmWhatsapp.customers') }}
      </b-button>
    </b-card>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import CrmCompanySwitcher from '@/components/crm/CrmCompanySwitcher.vue'
import { Icon } from '@iconify/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { crmApi } from '@/api'
import { useCrmWorkspace } from '@/composables/useCrmWorkspace'

const { t, locale } = useI18n()
const { activeBusinessId, loadWorkspace } = useCrmWorkspace()

const loading = ref(true)
const busy = ref(false)
const error = ref('')
const info = ref('')
const status = ref<Record<string, unknown> | null>(null)
const message = ref('')
const segment = ref('all')
const showWrite = ref(false)

const platformReady = computed(() => status.value?.platform_whatsapp_ready === true)
const connected = computed(() => status.value?.connected === true)
const canCampaign = computed(() => platformReady.value || connected.value)

const segmentOptions = computed(() => [
  { value: 'all', text: t('sellerCrmWhatsapp.segmentAll') },
])

function sentLine(data: Record<string, unknown>) {
  let line = t('sellerCrmWhatsapp.sent', {
    sent: String(data.delivered ?? 0),
    failed: String(data.deliver_failed ?? 0),
  })
  const remaining = Number(data.remaining ?? 0)
  if (remaining > 0) {
    line = `${line} · ${t('sellerCrmWhatsapp.sentMore', { remaining: String(remaining) })}`
  }
  return line
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await crmApi.getWhatsAppConnection({
      business_id: activeBusinessId.value ?? undefined,
    })
    status.value = (data ?? {}) as Record<string, unknown>
  } catch (e: unknown) {
    error.value = (e as { message?: string }).message ?? t('sellerCrmWhatsapp.loadFail')
  } finally {
    loading.value = false
  }
}

async function runNewArrivals() {
  busy.value = true
  error.value = ''
  info.value = ''
  try {
    const { data } = await crmApi.whatsappCampaignNewArrivals({
      business_id: activeBusinessId.value ?? undefined,
      language: String(locale.value || 'sw'),
      deliver: true,
    })
    const row = (data ?? {}) as Record<string, unknown>
    info.value = `${sentLine(row)} · ${t('sellerCrmWhatsapp.products', { count: String(row.product_count ?? 0) })}`
  } catch (e: unknown) {
    error.value = (e as { message?: string }).message ?? t('sellerCrmWhatsapp.sendFail')
  } finally {
    busy.value = false
  }
}

async function runBroadcast() {
  await sendBroadcast(segment.value, false)
}

async function sendBroadcast(seg: string, allowEmpty: boolean) {
  const msg = message.value.trim()
  if (!msg && !allowEmpty) {
    error.value = t('sellerCrmWhatsapp.enterMessage')
    return
  }
  busy.value = true
  error.value = ''
  info.value = ''
  try {
    const { data } = await crmApi.whatsappCampaignBroadcast({
      business_id: activeBusinessId.value ?? undefined,
      message: msg,
      language: String(locale.value || 'sw'),
      segment: seg,
      deliver: true,
    })
    info.value = sentLine((data ?? {}) as Record<string, unknown>)
  } catch (e: unknown) {
    error.value = (e as { message?: string }).message ?? t('sellerCrmWhatsapp.sendFail')
  } finally {
    busy.value = false
  }
}

watch(activeBusinessId, () => load())

onMounted(async () => {
  await loadWorkspace()
  load()
})
</script>
