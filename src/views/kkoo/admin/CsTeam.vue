<template>
  <VerticalLayout>
    <b-row>
      <b-col cols="12" lg="7" class="mb-3">
        <b-card>
          <template #header>
            <div class="d-flex justify-content-between align-items-center gap-2">
              <span class="fw-semibold">Customer care team</span>
              <router-link :to="{ name: 'admin.cs.workbench' }" class="btn btn-sm btn-outline-secondary">
                ← Workbench
              </router-link>
            </div>
          </template>
          <p class="text-muted">
            Add agents by phone or user id. They get staff access so they can use the CS workbench and admin tools.
          </p>
          <div class="form-check mb-3">
            <input id="incInactive" v-model="includeInactive" class="form-check-input" type="checkbox" @change="load" />
            <label class="form-check-label" for="incInactive">Show inactive</label>
          </div>
          <b-table v-if="members.length" :items="members" :fields="fields" striped responsive small>
            <template #cell(member)="row">
              <div class="fw-semibold">
                <router-link :to="{ name: 'admin.users.detail', params: { id: String(row.item.user_id) } }">
                  {{ row.item.user?.name || `User #${row.item.user_id}` }}
                </router-link>
              </div>
              <div class="text-muted small">{{ row.item.user?.phone_number }}</div>
            </template>
            <template #cell(role)="row">
              <b-form-select
                :model-value="row.item.role"
                :options="roleOptions"
                size="sm"
                class="w-auto"
                @update:model-value="(v: string | number | null) => changeRole(row.item, String(v || 'agent'))"
              />
            </template>
            <template #cell(active)="row">
              <b-badge :variant="row.item.active ? 'success' : 'secondary'">
                {{ row.item.active ? 'Active' : 'Inactive' }}
              </b-badge>
            </template>
            <template #cell(actions)="row">
              <b-button
                v-if="row.item.active"
                size="sm"
                variant="outline-danger"
                @click="setActive(row.item, false)"
              >
                Remove
              </b-button>
              <b-button
                v-else
                size="sm"
                variant="outline-success"
                @click="setActive(row.item, true)"
              >
                Restore
              </b-button>
            </template>
          </b-table>
          <p v-else-if="loading" class="text-muted">Loading…</p>
          <p v-else-if="error" class="text-danger">{{ error }}</p>
          <EmptyState v-else />
        </b-card>
      </b-col>

      <b-col cols="12" lg="5">
        <b-card title="Add team member">
          <b-form-group label="Phone number" class="mb-2">
            <b-form-input v-model="phone" placeholder="+2557…" />
          </b-form-group>
          <b-form-group label="Or user ID" class="mb-2">
            <b-form-input v-model="userId" type="number" min="1" placeholder="Optional if phone set" />
          </b-form-group>
          <b-form-group label="Role" class="mb-2">
            <b-form-select v-model="role" :options="roleOptions" />
          </b-form-group>
          <b-form-group label="Note" class="mb-2">
            <b-form-input v-model="note" placeholder="e.g. Dar office shift" />
          </b-form-group>
          <div class="form-check mb-3">
            <input id="grantStaff" v-model="grantStaff" class="form-check-input" type="checkbox" />
            <label class="form-check-label" for="grantStaff">
              Grant staff access (superuser only — user must already be staff otherwise)
            </label>
          </div>
          <b-button variant="success" :disabled="adding || (!phone.trim() && !userId)" @click="addMember">
            {{ adding ? 'Adding…' : 'Add to Customer Care team' }}
          </b-button>
          <p v-if="addError" class="text-danger small mt-2 mb-0">{{ addError }}</p>
          <p v-if="addOk" class="text-success small mt-2 mb-0">{{ addOk }}</p>
        </b-card>
      </b-col>
    </b-row>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import EmptyState from '@/components/EmptyState.vue'
import { onMounted, ref } from 'vue'
import { supportCsApi, type SupportTeamMember } from '@/api/supportCs'
import { formatApiError } from '@/utils/formatApiError'

const members = ref<SupportTeamMember[]>([])
const loading = ref(false)
const error = ref('')
const includeInactive = ref(false)

const phone = ref('')
const userId = ref('')
const role = ref('agent')
const note = ref('')
const grantStaff = ref(true)
const adding = ref(false)
const addError = ref('')
const addOk = ref('')

const roleOptions = [
  { value: 'agent', text: 'Agent' },
  { value: 'lead', text: 'Lead' },
]

const fields = [
  { key: 'member', label: 'Member' },
  { key: 'role', label: 'Role' },
  { key: 'active', label: 'Status' },
  { key: 'note', label: 'Note' },
  { key: 'actions', label: '' },
]

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await supportCsApi.listTeam({ include_inactive: includeInactive.value })
    members.value = data.results || []
  } catch (e) {
    error.value = formatApiError(e, 'Failed to load team')
    members.value = []
  } finally {
    loading.value = false
  }
}

async function addMember() {
  adding.value = true
  addError.value = ''
  addOk.value = ''
  try {
    const payload: {
      phone_number?: string
      user_id?: number
      role: string
      note?: string
      grant_staff: boolean
    } = {
      role: role.value,
      note: note.value.trim() || undefined,
      grant_staff: grantStaff.value,
    }
    if (userId.value) payload.user_id = Number(userId.value)
    if (phone.value.trim()) payload.phone_number = phone.value.trim()
    const { data } = await supportCsApi.addTeamMember(payload)
    addOk.value = data.reactivated
      ? `Reactivated ${data.user?.name || data.user_id}`
      : `Added ${data.user?.name || data.user_id}`
    phone.value = ''
    userId.value = ''
    note.value = ''
    await load()
  } catch (e) {
    addError.value = formatApiError(e, 'Could not add member')
  } finally {
    adding.value = false
  }
}

async function changeRole(row: SupportTeamMember, next: string) {
  try {
    await supportCsApi.patchTeamMember(row.id, { role: next })
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Could not change role')
  }
}

async function setActive(row: SupportTeamMember, active: boolean) {
  try {
    await supportCsApi.patchTeamMember(row.id, { active })
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Could not update member')
  }
}

onMounted(() => void load())
</script>
