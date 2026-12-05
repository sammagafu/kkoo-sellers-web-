<template>
  <VerticalLayout>
    <b-row class="g-3">
      <b-col lg="8">
        <b-card title="Automations" class="mb-3">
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

        <!-- Optional Audience Targeting Builder (serializes to marketing_automations.targeting_rules) -->
        <b-card>
          <template #header>
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div>
                <h5 class="mb-0">Audience Targeting (<code>targeting_rules</code>)</h5>
                <small class="text-muted">
                  Optional smart filter builder for <code>marketing_automations</code> rules — preview audience size and copy JSON.
                </small>
              </div>
              <b-button
                v-if="hasTargetingRules"
                size="sm"
                variant="link"
                class="p-0 small"
                @click="clearTargeting"
              >
                Clear filters
              </b-button>
            </div>
          </template>

          <div class="mb-3">
            <div class="small fw-semibold mb-1">Include ML Segments</div>
            <div class="auto-pill-row">
              <button
                v-for="seg in mlSegmentOptions"
                :key="'inc-' + seg"
                type="button"
                class="auto-pill"
                :class="{ 'auto-pill--on': targetingForm.ml_segments.includes(seg) }"
                @click="toggleSegment('ml_segments', seg)"
              >
                {{ seg }}
              </button>
            </div>
          </div>

          <div class="mb-3">
            <div class="small fw-semibold mb-1">Exclude ML Segments</div>
            <div class="auto-pill-row">
              <button
                v-for="seg in mlSegmentOptions"
                :key="'exc-' + seg"
                type="button"
                class="auto-pill"
                :class="{ 'auto-pill--danger': targetingForm.exclude_ml_segments.includes(seg) }"
                @click="toggleSegment('exclude_ml_segments', seg)"
              >
                {{ seg }}
              </button>
            </div>
          </div>

          <b-row class="g-3 mb-3">
            <b-col md="6">
              <div class="small fw-semibold mb-1">Cross-vertical: Has used</div>
              <div class="d-flex flex-wrap gap-3">
                <b-form-checkbox
                  v-for="v in verticalOptions"
                  :key="'has-' + v.value"
                  :model-value="targetingForm.vertical_has.includes(v.value)"
                  @update:model-value="toggleVertical('vertical_has', v.value, Boolean($event))"
                >
                  {{ v.label }}
                </b-form-checkbox>
              </div>
            </b-col>
            <b-col md="6">
              <div class="small fw-semibold mb-1">Cross-vertical: Missing (has NOT used)</div>
              <div class="d-flex flex-wrap gap-3">
                <b-form-checkbox
                  v-for="v in verticalOptions"
                  :key="'miss-' + v.value"
                  :model-value="targetingForm.vertical_missing.includes(v.value)"
                  @update:model-value="toggleVertical('vertical_missing', v.value, Boolean($event))"
                >
                  {{ v.label }}
                </b-form-checkbox>
              </div>
            </b-col>
          </b-row>

          <b-row class="g-2 mb-3">
            <b-col sm="6">
              <b-form-group label="Cities (comma-separated)" class="mb-0">
                <b-form-input
                  v-model="targetingForm.citiesText"
                  placeholder="Dar es Salaam, Arusha, Mwanza"
                />
              </b-form-group>
            </b-col>
            <b-col sm="6">
              <b-form-group label="Zones / Districts (comma-separated)" class="mb-0">
                <b-form-input
                  v-model="targetingForm.zonesText"
                  placeholder="Kinondoni, Mikocheni, Masaki"
                />
              </b-form-group>
            </b-col>
            <b-col cols="6" md="3">
              <b-form-group label="Min Orders" class="mb-0">
                <b-form-input v-model="targetingForm.min_orders" type="number" min="0" placeholder="Any" />
              </b-form-group>
            </b-col>
            <b-col cols="6" md="3">
              <b-form-group label="Max Orders" class="mb-0">
                <b-form-input v-model="targetingForm.max_orders" type="number" min="0" placeholder="Any" />
              </b-form-group>
            </b-col>
            <b-col cols="6" md="3">
              <b-form-group label="Days Inactive (Min)" class="mb-0">
                <b-form-input v-model="targetingForm.days_inactive_min" type="number" min="0" placeholder="Any" />
              </b-form-group>
            </b-col>
            <b-col cols="6" md="3">
              <b-form-group label="Days Inactive (Max)" class="mb-0">
                <b-form-input v-model="targetingForm.days_inactive_max" type="number" min="0" placeholder="Any" />
              </b-form-group>
            </b-col>
          </b-row>

          <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
            <b-button
              size="sm"
              variant="outline-primary"
              :disabled="previewLoading"
              @click="previewTargetingAudience"
            >
              {{ previewLoading ? 'Previewing…' : 'Preview Matching Buyers' }}
            </b-button>
            <b-button
              size="sm"
              variant="outline-secondary"
              @click="copyTargetingJson"
            >
              {{ copiedJson ? 'Copied JSON ✓' : 'Copy targeting_rules JSON' }}
            </b-button>
            <span
              v-if="previewResult"
              class="badge text-bg-success fs-6 fw-semibold py-2 px-3"
            >
              Matches {{ previewResult.matched_users }} buyers
            </span>
            <span v-if="previewResult?.sample_user_ids?.length" class="small text-muted">
              Sample IDs: {{ previewResult.sample_user_ids.slice(0, 8).join(', ') }}
            </span>
          </div>

          <p v-if="previewError" class="text-danger small mb-2">{{ previewError }}</p>

          <div class="auto-json-box">
            <div class="small text-muted mb-1">Serialized <code>targeting_rules</code> payload:</div>
            <pre class="mb-0 small"><code>{{ serializedTargetingJson }}</code></pre>
          </div>
        </b-card>
      </b-col>
    </b-row>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import { computed, reactive, ref } from 'vue'
import { automationsAdminApi } from '@/api/automations'
import {
  adminPreviewCampaignTargeting,
  type CampaignTargetingPreviewResult,
  type CampaignTargetingRules,
} from '@/api/campaigns'
import { formatApiError } from '@/utils/formatApiError'

const busy = ref<'' | 'notify' | 'marketing'>('')
const summary = ref('')
const error = ref('')

const mlSegmentOptions = ['Champions', 'Loyal', 'Potential', 'At Risk', 'Hibernating'] as const
const verticalOptions = [
  { value: 'ride', label: 'Ride' },
  { value: 'food', label: 'Food' },
  { value: 'grocery', label: 'Grocery' },
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'parcel', label: 'Parcel' },
  { value: 'hotel', label: 'Hotel' },
] as const

const targetingForm = reactive({
  ml_segments: [] as string[],
  exclude_ml_segments: [] as string[],
  vertical_has: [] as string[],
  vertical_missing: [] as string[],
  citiesText: '',
  zonesText: '',
  min_orders: '',
  max_orders: '',
  days_inactive_min: '',
  days_inactive_max: '',
})

const previewLoading = ref(false)
const previewResult = ref<CampaignTargetingPreviewResult | null>(null)
const previewError = ref('')
const copiedJson = ref(false)

function parseCsvList(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function parseOptionalInt(raw: string | number): number | undefined {
  const s = String(raw ?? '').trim()
  if (!s) return undefined
  const n = Number(s)
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : undefined
}

const targetingRules = computed<CampaignTargetingRules>(() => {
  const rules: CampaignTargetingRules = {}
  if (targetingForm.ml_segments.length) rules.ml_segments = [...targetingForm.ml_segments]
  if (targetingForm.exclude_ml_segments.length) {
    rules.exclude_ml_segments = [...targetingForm.exclude_ml_segments]
  }
  if (targetingForm.vertical_has.length) rules.vertical_has = [...targetingForm.vertical_has]
  if (targetingForm.vertical_missing.length) {
    rules.vertical_missing = [...targetingForm.vertical_missing]
  }
  const cities = parseCsvList(targetingForm.citiesText)
  if (cities.length) rules.cities = cities
  const zones = parseCsvList(targetingForm.zonesText)
  if (zones.length) rules.zones = zones

  const minOrders = parseOptionalInt(targetingForm.min_orders)
  if (minOrders !== undefined) rules.min_orders = minOrders
  const maxOrders = parseOptionalInt(targetingForm.max_orders)
  if (maxOrders !== undefined) rules.max_orders = maxOrders
  const daysMin = parseOptionalInt(targetingForm.days_inactive_min)
  if (daysMin !== undefined) rules.days_inactive_min = daysMin
  const daysMax = parseOptionalInt(targetingForm.days_inactive_max)
  if (daysMax !== undefined) rules.days_inactive_max = daysMax

  return rules
})

const hasTargetingRules = computed(() => Object.keys(targetingRules.value).length > 0)
const serializedTargetingJson = computed(() => JSON.stringify(targetingRules.value, null, 2))

function toggleSegment(field: 'ml_segments' | 'exclude_ml_segments', seg: string) {
  const list = targetingForm[field]
  const idx = list.indexOf(seg)
  if (idx >= 0) {
    list.splice(idx, 1)
  } else {
    list.push(seg)
    const otherField = field === 'ml_segments' ? 'exclude_ml_segments' : 'ml_segments'
    const otherIdx = targetingForm[otherField].indexOf(seg)
    if (otherIdx >= 0) targetingForm[otherField].splice(otherIdx, 1)
  }
  previewResult.value = null
}

function toggleVertical(field: 'vertical_has' | 'vertical_missing', val: string, checked: boolean) {
  const list = targetingForm[field]
  const idx = list.indexOf(val)
  if (checked && idx < 0) {
    list.push(val)
    const otherField = field === 'vertical_has' ? 'vertical_missing' : 'vertical_has'
    const otherIdx = targetingForm[otherField].indexOf(val)
    if (otherIdx >= 0) targetingForm[otherField].splice(otherIdx, 1)
  } else if (!checked && idx >= 0) {
    list.splice(idx, 1)
  }
  previewResult.value = null
}

function clearTargeting() {
  targetingForm.ml_segments = []
  targetingForm.exclude_ml_segments = []
  targetingForm.vertical_has = []
  targetingForm.vertical_missing = []
  targetingForm.citiesText = ''
  targetingForm.zonesText = ''
  targetingForm.min_orders = ''
  targetingForm.max_orders = ''
  targetingForm.days_inactive_min = ''
  targetingForm.days_inactive_max = ''
  previewResult.value = null
  previewError.value = ''
}

async function previewTargetingAudience() {
  previewLoading.value = true
  previewError.value = ''
  try {
    previewResult.value = await adminPreviewCampaignTargeting(targetingRules.value)
  } catch (e) {
    previewError.value = formatApiError(e, 'Could not preview matching audience')
  } finally {
    previewLoading.value = false
  }
}

async function copyTargetingJson() {
  try {
    await navigator.clipboard.writeText(JSON.stringify(targetingRules.value))
    copiedJson.value = true
    setTimeout(() => {
      copiedJson.value = false
    }, 2000)
  } catch {
    copiedJson.value = false
  }
}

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

<style scoped>
.auto-pill-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.auto-pill {
  padding: 0.28rem 0.72rem;
  border-radius: 999px;
  border: 1px solid var(--bs-border-color, #d0d5dd);
  background: var(--bs-body-bg, #fff);
  color: var(--bs-body-color, #212529);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}
.auto-pill--on {
  background: #5c308f;
  border-color: #5c308f;
  color: #fff;
}
.auto-pill--danger {
  background: #dc3545;
  border-color: #dc3545;
  color: #fff;
}
.auto-json-box {
  padding: 0.75rem;
  border-radius: 0.5rem;
  background: var(--bs-tertiary-bg, #f8f9fa);
  border: 1px solid var(--bs-border-color, #e6e8ec);
}
</style>
