<template>
  <VerticalLayout>
    <b-card title="Gamification">
      <p class="text-muted mb-3">
        Manage achievements and grant them manually for support or campaigns.
      </p>

      <div class="d-flex flex-wrap gap-2 mb-3">
        <b-button variant="primary" size="sm" @click="openCreate">Create achievement</b-button>
        <b-button variant="outline-primary" size="sm" @click="grantOpen = true">Grant to user</b-button>
        <b-button variant="outline-secondary" size="sm" :disabled="loading" @click="load">Refresh</b-button>
      </div>

      <b-alert v-if="error" variant="danger" show dismissible @dismissed="error = ''">{{ error }}</b-alert>
      <b-alert v-if="ok" variant="success" show dismissible @dismissed="ok = ''">{{ ok }}</b-alert>

      <div v-if="loading" class="text-muted py-4">Loading…</div>
      <div v-else class="table-responsive">
        <table class="table table-sm align-middle">
          <thead>
            <tr>
              <th>Achievement</th>
              <th>Category</th>
              <th>XP</th>
              <th>Rarity</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in achievements" :key="a.id">
              <td>
                <div class="fw-semibold">{{ a.title }}</div>
                <code class="small">{{ a.code }}</code>
                <div v-if="a.description" class="small text-muted mt-1">{{ a.description }}</div>
              </td>
              <td>{{ a.category }}</td>
              <td>{{ a.xp_reward }}</td>
              <td>{{ a.rarity }}</td>
              <td>
                <span class="badge" :class="a.is_active ? 'text-bg-success' : 'text-bg-secondary'">
                  {{ a.is_active ? 'Active' : 'Off' }}
                </span>
              </td>
              <td class="text-end">
                <b-button size="sm" variant="outline-primary" @click="openEdit(a)">Edit</b-button>
              </td>
            </tr>
            <tr v-if="!achievements.length">
              <td colspan="6" class="text-muted text-center py-4">No achievements yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </b-card>

    <b-modal
      v-model="formOpen"
      :title="editingId ? 'Edit achievement' : 'Create achievement'"
      ok-title="Save"
      @ok.prevent="save"
    >
      <b-form-group label="Code">
        <b-form-input v-model="form.code" :disabled="!!editingId" placeholder="first_order" />
      </b-form-group>
      <b-form-group label="Title">
        <b-form-input v-model="form.title" />
      </b-form-group>
      <b-form-group label="Description">
        <b-form-textarea v-model="form.description" rows="2" />
      </b-form-group>
      <b-form-group label="Category">
        <b-form-select v-model="form.category" :options="categoryOptions" />
      </b-form-group>
      <b-form-group label="Rarity">
        <b-form-select v-model="form.rarity" :options="rarityOptions" />
      </b-form-group>
      <b-form-group label="XP reward">
        <b-form-input v-model.number="form.xp_reward" type="number" min="0" />
      </b-form-group>
      <b-form-group label="Sort order">
        <b-form-input v-model.number="form.sort_order" type="number" />
      </b-form-group>
      <b-form-checkbox v-if="editingId" v-model="form.is_active" switch>Active</b-form-checkbox>
    </b-modal>

    <b-modal v-model="grantOpen" title="Grant achievement" ok-title="Grant" @ok.prevent="grant">
      <b-form-group label="User ID">
        <b-form-input v-model.number="grantForm.user_id" type="number" min="1" />
      </b-form-group>
      <b-form-group label="Achievement code">
        <b-form-select
          v-model="grantForm.achievement_code"
          :options="achievementCodeOptions"
        />
      </b-form-group>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import {
  adminCreateAchievement,
  adminGrantAchievement,
  adminListAchievements,
  adminPatchAchievement,
} from '@/api/gamification'
import type { Achievement } from '@/types/gamification'
import { formatApiError } from '@/utils/formatApiError'

const achievements = ref<Achievement[]>([])
const loading = ref(false)
const error = ref('')
const ok = ref('')
const formOpen = ref(false)
const editingId = ref<number | null>(null)
const form = ref({
  code: '',
  title: '',
  description: '',
  category: 'orders' as Achievement['category'],
  rarity: 'common' as Achievement['rarity'],
  xp_reward: 50,
  sort_order: 0,
  is_active: true,
})
const categoryOptions = [
  { value: 'orders', text: 'Orders' },
  { value: 'social', text: 'Social' },
  { value: 'exploration', text: 'Exploration' },
  { value: 'loyalty', text: 'Loyalty' },
  { value: 'milestone', text: 'Milestone' },
]
const rarityOptions = [
  { value: 'common', text: 'Common' },
  { value: 'rare', text: 'Rare' },
  { value: 'epic', text: 'Epic' },
  { value: 'legendary', text: 'Legendary' },
]
const grantOpen = ref(false)
const grantForm = ref({ user_id: 0, achievement_code: '' })
const achievementCodeOptions = computed(() => [
  { value: '', text: 'Select…' },
  ...achievements.value.map((a) => ({ value: a.code, text: `${a.title} (${a.code})` })),
])

async function load() {
  loading.value = true
  error.value = ''
  try {
    achievements.value = await adminListAchievements()
    // #region agent log
    fetch('http://127.0.0.1:7341/ingest/d6016639-adb1-4fa0-8910-fd9cfc8e3514',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c93954'},body:JSON.stringify({sessionId:'c93954',runId:'phase-b',hypothesisId:'H5',location:'Gamification.vue:load',message:'achievements loaded',data:{rows:achievements.value.length},timestamp:Date.now()})}).catch(()=>{})
    // #endregion
  } catch (e) {
    // #region agent log
    fetch('http://127.0.0.1:7341/ingest/d6016639-adb1-4fa0-8910-fd9cfc8e3514',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c93954'},body:JSON.stringify({sessionId:'c93954',runId:'phase-b',hypothesisId:'H5',location:'Gamification.vue:load',message:'achievements failed',data:{err:formatApiError(e,'fail')},timestamp:Date.now()})}).catch(()=>{})
    // #endregion
    error.value = formatApiError(e, 'Could not load achievements')
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  form.value = {
    code: '',
    title: '',
    description: '',
    category: 'orders',
    rarity: 'common',
    xp_reward: 50,
    sort_order: 0,
    is_active: true,
  }
  formOpen.value = true
}

function openEdit(a: Achievement) {
  editingId.value = a.id
  form.value = {
    code: a.code,
    title: a.title,
    description: a.description || '',
    category: a.category,
    rarity: a.rarity,
    xp_reward: a.xp_reward,
    sort_order: a.sort_order,
    is_active: a.is_active,
  }
  formOpen.value = true
}

async function save() {
  error.value = ''
  ok.value = ''
  try {
    if (editingId.value) {
      await adminPatchAchievement(editingId.value, {
        title: form.value.title,
        description: form.value.description,
        category: form.value.category,
        rarity: form.value.rarity,
        xp_reward: form.value.xp_reward,
        sort_order: form.value.sort_order,
        is_active: form.value.is_active,
      })
      ok.value = 'Achievement updated'
    } else {
      await adminCreateAchievement({
        code: form.value.code.trim(),
        title: form.value.title.trim(),
        description: form.value.description,
        category: form.value.category,
        rarity: form.value.rarity,
        xp_reward: form.value.xp_reward,
        sort_order: form.value.sort_order,
      })
      ok.value = 'Achievement created'
    }
    formOpen.value = false
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Save failed')
  }
}

async function grant() {
  error.value = ''
  ok.value = ''
  try {
    await adminGrantAchievement({
      user_id: grantForm.value.user_id,
      achievement_code: grantForm.value.achievement_code,
    })
    grantOpen.value = false
    ok.value = 'Achievement granted'
  } catch (e) {
    error.value = formatApiError(e, 'Grant failed')
  }
}

onMounted(load)
</script>
