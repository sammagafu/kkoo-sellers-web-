<template>
  <VerticalLayout>
    <GrowthGuide
      title="WhatsApp offers"
      what="A Marketing message from the KkooApp WhatsApp number, with your offer banner on top. The same image is posted to the buyer in-app inbox. Shop now opens the offer page. Stop promotions unsubscribes that phone."
      :steps="[
        'Write the offer and the expiry date exactly as they should appear on WhatsApp and in the app inbox.',
        'Paste a public https image URL (JPG/PNG, about 1200×628, under 5 MB). Meta fetches this on every send; the buyer app shows the same banner.',
        'Set a short offer code (Shop now uses kkooapp.co.tz/offer/CODE), estimate, then send a test.',
      ]"
      actions="Only opted-in buyers are messaged on WhatsApp; they also get an in-app notification with the banner. English and Swahili image templates are approved; French falls back to English until approved."
    />
    <b-card>
      <div class="d-flex flex-wrap align-items-start gap-3 mb-3">
        <div class="me-auto">
          <h1 class="h4 mb-1">WhatsApp offer broadcasts</h1>
          <p class="text-muted mb-0">
            Template <code>kkoo_offer_broadcast_image</code>. Recipients must have WhatsApp marketing turned on. The
            same banner is stored in their in-app notifications.
          </p>
        </div>
        <b-button variant="outline-secondary" :disabled="loading" @click="load">Refresh</b-button>
      </div>

      <b-alert v-if="error" variant="danger" show>{{ error }}</b-alert>
      <b-alert v-if="info" variant="success" show>{{ info }}</b-alert>

      <b-form class="mb-4" @submit.prevent>
        <b-form-group label="Offer text (template body 1)">
          <b-form-textarea v-model="form.offer_text" rows="2" maxlength="512" placeholder="20% off stalls this weekend" />
        </b-form-group>
        <div class="row g-3">
          <div class="col-md-4">
            <b-form-group label="Valid until (template body 2)">
              <b-form-input v-model="form.valid_until" maxlength="60" placeholder="2 Nov 2026" />
            </b-form-group>
          </div>
          <div class="col-md-4">
            <b-form-group label="Offer code (Shop now)">
              <b-form-input v-model="form.offer_code" maxlength="32" placeholder="WEEKEND20" />
            </b-form-group>
          </div>
          <div class="col-md-4">
            <b-form-group label="Language">
              <b-form-select v-model="form.language" :options="languageOptions" />
            </b-form-group>
          </div>
        </div>
        <b-form-group label="Offer image URL (public https)">
          <b-form-input
            v-model="form.image_url"
            type="url"
            placeholder="https://cdn.example.com/kkoo-weekend-offer.jpg"
            required
          />
          <template #description>
            JPG or PNG under 5 MB, around 1200×628. Shown on WhatsApp and in the buyer inbox. Facebook must be able to
            download this URL. Leave empty only if <code>WHATSAPP_OFFER_BROADCAST_IMAGE_URL</code> is set on the API.
          </template>
        </b-form-group>
        <img
          v-if="form.image_url"
          :src="form.image_url"
          alt="Offer banner preview"
          class="rounded mb-3"
          style="max-height: 160px; max-width: 100%; object-fit: cover;"
        />
        <b-form-checkbox v-model="form.use_image" class="mb-3">
          Send with image header (<code>kkoo_offer_broadcast_image</code>) — keep on so WhatsApp and in-app both show the
          banner
        </b-form-checkbox>
        <b-form-group label="Test user IDs (optional)">
          <b-form-input v-model="testUserIdsText" placeholder="e.g. 12, 45 — must be opted in" />
        </b-form-group>
        <p v-if="estimateText" class="fw-semibold">{{ estimateText }}</p>
        <div class="d-flex flex-wrap gap-2">
          <b-button variant="outline-secondary" :disabled="sending" @click="runEstimate">Estimate</b-button>
          <b-button variant="outline-success" :disabled="sending" @click="runTest">Send test</b-button>
          <b-button variant="success" :disabled="sending" @click="runLive">{{ sending ? 'Sending…' : 'Send to opted-in users' }}</b-button>
        </div>
      </b-form>

      <b-table v-if="items.length" :items="items" :fields="fields" striped responsive>
        <template #cell(offer_code)="data">
          <code>{{ data.item.offer_code }}</code>
        </template>
        <template #cell(image_url)="data">
          <img
            v-if="data.item.image_url"
            :src="data.item.image_url"
            alt=""
            style="width: 72px; height: 40px; object-fit: cover; border-radius: 4px;"
          />
          <span v-else class="text-muted">—</span>
        </template>
        <template #cell(valid_until)="data">
          <span :title="formatExactDateTime(data.item.valid_until)">{{ formatHumanDateTime(data.item.valid_until) }}</span>
        </template>
        <template #cell(status)="data">
          <b-badge :variant="statusVariant(data.item.status)">{{ data.item.status }}</b-badge>
        </template>
      </b-table>
      <p v-else-if="loading" class="text-muted">Loading…</p>
      <EmptyState v-else />
    </b-card>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import GrowthGuide from '@/components/kkoo/GrowthGuide.vue'
import EmptyState from '@/components/EmptyState.vue'
import { whatsappBroadcastsAdminApi, type OfferBroadcastRow } from '@/api/whatsappBroadcasts'
import { formatApiError } from '@/utils/formatApiError'
import { formatExactDateTime, formatHumanDateTime } from '@/utils/humanFormat'

const loading = ref(false)
const sending = ref(false)
const error = ref('')
const info = ref('')
const estimateText = ref('')
const items = ref<OfferBroadcastRow[]>([])
const testUserIdsText = ref('')
const form = reactive({
  offer_text: '',
  valid_until: '',
  offer_code: '',
  language: 'en',
  image_url: '',
  use_image: true,
})

const languageOptions = [
  { value: 'en', text: 'English (approved)' },
  { value: 'sw', text: 'Swahili (approved)' },
  { value: 'fr', text: 'French (falls back to English until approved)' },
  { value: 'auto', text: 'Auto (user language, English fallback)' },
]

const fields = [
  { key: 'id', label: 'ID' },
  { key: 'offer_code', label: 'Code' },
  { key: 'image_url', label: 'Image' },
  { key: 'template', label: 'Template' },
  { key: 'offer_text', label: 'Offer' },
  { key: 'valid_until', label: 'Until' },
  { key: 'language', label: 'Lang' },
  { key: 'status', label: 'Status' },
  { key: 'targeted', label: 'Targeted' },
  { key: 'delivered', label: 'Sent' },
  { key: 'failed', label: 'Failed' },
  { key: 'skipped', label: 'Skipped' },
]

function statusVariant(status: string) {
  if (status === 'done') return 'success'
  if (status === 'failed') return 'danger'
  if (status === 'sending' || status === 'queued') return 'warning'
  return 'secondary'
}

function parseUserIds() {
  return testUserIdsText.value
    .split(/[,\s]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0)
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await whatsappBroadcastsAdminApi.list()
    items.value = data.results || []
  } catch (e) {
    error.value = formatApiError(e)
  } finally {
    loading.value = false
  }
}

function payload(extra: { dry_run?: boolean; user_ids?: number[]; wait?: boolean }) {
  return {
    offer_text: form.offer_text,
    valid_until: form.valid_until,
    offer_code: form.offer_code,
    language: form.language,
    image_url: form.image_url,
    use_image: form.use_image,
    ...extra,
  }
}

async function runEstimate() {
  sending.value = true
  error.value = ''
  info.value = ''
  try {
    const { data } = await whatsappBroadcastsAdminApi.create(payload({ dry_run: true, user_ids: parseUserIds() }))
    const row = data as Record<string, unknown>
    estimateText.value = `${row.opted_in ?? 0} opted-in recipients` +
      (row.skipped_no_opt_in ? ` (${row.skipped_no_opt_in} skipped)` : '')
  } catch (e) {
    error.value = formatApiError(e)
  } finally {
    sending.value = false
  }
}

async function runTest() {
  const ids = parseUserIds()
  if (!ids.length) {
    error.value = 'Add at least one opted-in test user ID.'
    return
  }
  sending.value = true
  error.value = ''
  info.value = ''
  try {
    await whatsappBroadcastsAdminApi.create(payload({ user_ids: ids, wait: true }))
    info.value = 'Test send queued.'
    await load()
  } catch (e) {
    error.value = formatApiError(e)
  } finally {
    sending.value = false
  }
}

async function runLive() {
  if (!window.confirm('Send this Marketing offer to all opted-in WhatsApp users?')) return
  sending.value = true
  error.value = ''
  info.value = ''
  try {
    await whatsappBroadcastsAdminApi.create(payload({}))
    info.value = 'Broadcast queued. Refresh to see delivery counts.'
    await load()
  } catch (e) {
    error.value = formatApiError(e)
  } finally {
    sending.value = false
  }
}

onMounted(load)
</script>
