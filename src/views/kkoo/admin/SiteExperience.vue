<template>
  <VerticalLayout>
    <b-card title="Site experience">
      <p class="text-muted mb-3">
        Toggle verticals and modules without redeploying. Changes apply on the next public settings fetch.
      </p>

      <div class="d-flex flex-wrap gap-2 mb-3">
        <b-button variant="primary" :disabled="saving" @click="save">{{ saving ? 'Saving…' : 'Save' }}</b-button>
        <b-button variant="outline-secondary" :disabled="loading" @click="load">Refresh</b-button>
      </div>

      <b-alert v-if="error" variant="danger" show dismissible @dismissed="error = ''">{{ error }}</b-alert>
      <b-alert v-if="ok" variant="success" show dismissible @dismissed="ok = ''">{{ ok }}</b-alert>

      <div v-if="loading" class="text-muted py-4">Loading…</div>
      <template v-else>
        <b-form-group label="Landing banner text" class="mb-3">
          <b-form-input v-model="landingBanner" placeholder="Optional banner on the marketing site" />
        </b-form-group>
        <b-form-checkbox v-model="onlineTesting" switch class="mb-4">
          Online testing mode
        </b-form-checkbox>

        <h2 class="h6">Verticals</h2>
        <div class="row g-2 mb-4">
          <div v-for="row in verticalRows" :key="row.id" class="col-md-6 col-lg-4">
            <div class="border rounded p-2 d-flex justify-content-between align-items-center gap-2">
              <div>
                <div class="fw-semibold">{{ row.label }}</div>
                <code class="small">{{ row.id }}</code>
              </div>
              <b-form-checkbox v-model="verticals[row.id]" switch />
            </div>
          </div>
        </div>

        <h2 class="h6">Modules</h2>
        <div class="row g-2">
          <div v-for="(on, key) in modules" :key="key" class="col-md-6 col-lg-4">
            <div class="border rounded p-2 d-flex justify-content-between align-items-center gap-2">
              <code class="small">{{ key }}</code>
              <b-form-checkbox v-model="modules[key]" switch />
            </div>
          </div>
          <div v-if="!Object.keys(modules).length" class="col-12 text-muted small">
            No module overrides loaded — saving verticals still works.
          </div>
        </div>
      </template>
    </b-card>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import {
  getAdminSiteExperience,
  patchAdminSiteExperience,
} from '@/api/sellerHelpTour'
import { formatApiError } from '@/utils/formatApiError'

type VerticalRow = { id: string; label: string }

const loading = ref(false)
const saving = ref(false)
const error = ref('')
const ok = ref('')
const onlineTesting = ref(false)
const landingBanner = ref('')
const verticalRows = ref<VerticalRow[]>([])
const verticals = reactive<Record<string, boolean>>({})
const modules = reactive<Record<string, boolean>>({})

function clearReactive(map: Record<string, boolean>) {
  for (const key of Object.keys(map)) delete map[key]
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const data = await getAdminSiteExperience()
    onlineTesting.value = Boolean(data.online_testing)
    landingBanner.value = String(data.landing_banner_text || '')
    clearReactive(verticals)
    clearReactive(modules)

    const overrides = data.vertical_overrides || {}
    const all =
      (data.verticals?.all as Array<{ id?: string; key?: string; name?: string; label?: string; enabled?: boolean }>) ||
      (data.verticals?.results as Array<{ id?: string; key?: string; name?: string; label?: string; enabled?: boolean }>) ||
      []
    verticalRows.value = all.map((v) => {
      const id = String(v.id || v.key || '')
      return { id, label: String(v.label || v.name || id) }
    }).filter((v) => v.id)
    for (const row of verticalRows.value) {
      const fromOverride = overrides[row.id]
      const fromRow = all.find((v) => String(v.id || v.key) === row.id)?.enabled
      verticals[row.id] = fromOverride ?? fromRow ?? true
    }

    const moduleSource = data.module_overrides || data.modules || {}
    if (moduleSource && typeof moduleSource === 'object' && !Array.isArray(moduleSource)) {
      for (const [key, value] of Object.entries(moduleSource as Record<string, unknown>)) {
        modules[key] = Boolean(value)
      }
    }
    // #region agent log
    fetch('http://127.0.0.1:7341/ingest/d6016639-adb1-4fa0-8910-fd9cfc8e3514',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c93954'},body:JSON.stringify({sessionId:'c93954',runId:'phase-b',hypothesisId:'H3',location:'SiteExperience.vue:load',message:'site experience loaded',data:{verticalRows:verticalRows.value.length,moduleKeys:Object.keys(modules).length,onlineTesting:onlineTesting.value},timestamp:Date.now()})}).catch(()=>{})
    // #endregion
  } catch (e) {
    // #region agent log
    fetch('http://127.0.0.1:7341/ingest/d6016639-adb1-4fa0-8910-fd9cfc8e3514',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c93954'},body:JSON.stringify({sessionId:'c93954',runId:'phase-b',hypothesisId:'H3',location:'SiteExperience.vue:load',message:'site experience load failed',data:{err:formatApiError(e,'fail')},timestamp:Date.now()})}).catch(()=>{})
    // #endregion
    error.value = formatApiError(e, 'Could not load site experience')
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  error.value = ''
  ok.value = ''
  try {
    await patchAdminSiteExperience({
      online_testing: onlineTesting.value,
      landing_banner_text: landingBanner.value,
      verticals: { ...verticals },
      modules: { ...modules },
    })
    ok.value = 'Site experience saved'
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Save failed')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
