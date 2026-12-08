<template>
  <VerticalLayout>
    <b-alert v-if="error" variant="danger" show dismissible @dismissed="error = ''">{{ error }}</b-alert>
    <b-alert v-if="success" variant="success" show dismissible @dismissed="success = ''">{{ success }}</b-alert>

    <!-- Quick Gate Check-In Bar -->
    <b-card class="mb-3">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h6 class="mb-0 fw-bold">Gate ticket check-in</h6>
          <small class="text-muted">Enter a paid ticket code (`KKOO-...`) to admit an attendee or group package.</small>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <b-form-input
            v-model="checkInCode"
            size="sm"
            placeholder="KKOO-XXXXXXXX"
            style="width: 14rem"
            @keyup.enter="doCheckIn"
          />
          <b-button size="sm" variant="primary" :disabled="checkingIn || !checkInCode.trim()" @click="doCheckIn">
            {{ checkingIn ? 'Checking in…' : 'Check in' }}
          </b-button>
        </div>
      </div>
    </b-card>

    <!-- Events & Group Packages Table -->
    <div class="mb-4">
      <KkooAdminTable
        title="Discover Events & Group Packages"
        subtitle="Publish concerts, festivals, and group packages (VIP tables, squad passes) with built-in bill splitting for buyers."
        :items="events as unknown as Record<string, unknown>[]"
        :columns="eventColumns"
        :loading="loading"
        :status-tabs="eventStatusTabs"
        v-model:status-value="eventStatusFilter"
        :search-keys="['title', 'venue_name', 'city', 'category', 'organizer_name']"
        search-placeholder="Search event, venue, city…"
        default-sort-key="starts_at"
        default-sort-dir="desc"
        export-filename="discover-events.csv"
        empty-title="No events yet"
        empty-message="Tap + Add event to publish an event or group package on Discover."
        @refresh="loadAll"
      >
        <template #toolbar-actions>
          <b-button size="sm" variant="primary" @click="openCreate">+ Add event</b-button>
        </template>

        <template #cell-title="{ item }">
          <div class="d-flex align-items-center gap-2">
            <img
              v-if="coverUrl(item as unknown as PlatformEventRow)"
              :src="coverUrl(item as unknown as PlatformEventRow)!"
              alt=""
              class="event-cover-thumb flex-shrink-0"
            />
            <div>
              <div class="fw-bold">{{ item.title }}</div>
              <div class="text-muted small">
                {{ item.venue_name || 'Venue TBD' }}<span v-if="item.city"> · {{ item.city }}</span>
              </div>
            </div>
          </div>
        </template>

        <template #cell-packages="{ item }">
          <div class="d-flex flex-wrap gap-1 align-items-center">
            <b-badge variant="light" class="text-dark border">
              {{ item.ticket_class_count ?? (item.ticket_classes as any)?.length ?? 0 }} tier(s)
            </b-badge>
            <b-badge v-if="item.has_group_packages" variant="primary" pill>
              {{ item.group_package_count }} Group package(s)
            </b-badge>
          </div>
          <div v-if="item.min_group_price" class="small text-muted mt-1">
            Group from {{ formatTzs(item.min_group_price) }}
          </div>
        </template>

        <template #cell-starts_at="{ item }">
          <div class="fw-semibold" :title="formatExactDateTime(item.starts_at)">
            {{ formatRelativeTime(item.starts_at) }}
          </div>
          <div class="small text-muted">{{ formatExactDateTime(item.starts_at) }}</div>
        </template>

        <template #cell-status="{ item }">
          <b-badge :variant="humanizeStatus(item.status).variant">
            {{ humanizeStatus(item.status).label }}
          </b-badge>
          <div v-if="item.is_featured" class="small text-primary mt-1">Featured</div>
        </template>

        <template #cell-actions="{ item }">
          <KkooRowActions
            :primary="{
              label: '+ Add package',
              variant: 'outline-primary',
              onClick: () => openAddTier(item as unknown as PlatformEventRow),
            }"
            :items="[
              {
                label: 'Publish event',
                icon: 'solar:check-circle-linear',
                hidden: item.status === 'published',
                onClick: () => publish(item as unknown as PlatformEventRow),
              },
              {
                label: 'Upload new cover',
                icon: 'solar:gallery-linear',
                onClick: () => triggerCoverUpload(item as unknown as PlatformEventRow),
              },
            ]"
          />
        </template>
      </KkooAdminTable>
      <input ref="rowCoverInput" type="file" accept="image/*" class="d-none" @change="onHiddenCoverSelected" />
    </div>

    <!-- Live Group & Split Ticket Bills Table -->
    <KkooAdminTable
      title="Split Ticket Bills"
      subtitle="Live group ticket splits where friends pay their own share before the event passes are issued."
      :items="splits as unknown as Record<string, unknown>[]"
      :columns="splitColumns"
      :loading="splitsLoading"
      :status-tabs="splitStatusTabs"
      v-model:status-value="splitStatusFilter"
      :search-keys="['share_code', 'host_name', 'host_phone', 'event.title', 'ticket_class.name']"
      search-placeholder="Search split code, host, event…"
      default-sort-key="created_at"
      default-sort-dir="desc"
      export-filename="event-ticket-splits.csv"
      empty-title="No split ticket bills yet"
      empty-message="When buyers split a ticket or group package with friends on Discover, live payment progress appears here."
      @refresh="loadSplits"
    >
      <template #cell-share_code="{ item }">
        <div class="fw-bold"><code>{{ item.share_code }}</code></div>
        <div class="small text-muted" :title="formatExactDateTime(item.created_at)">
          {{ formatRelativeTime(item.created_at) }}
        </div>
      </template>

      <template #cell-event="{ item }">
        <div class="fw-semibold">{{ (item.event as any)?.title || 'Event' }}</div>
        <div class="small text-muted">
          {{ (item.ticket_class as any)?.name || 'Ticket' }}
          <b-badge v-if="(item.ticket_class as any)?.is_group_package" variant="info" class="ms-1">
            Group of {{ (item.ticket_class as any)?.group_size || 2 }}
          </b-badge>
        </div>
      </template>

      <template #cell-host="{ item }">
        <div class="fw-semibold">{{ item.host_name || '—' }}</div>
        <div class="small text-muted">{{ item.host_phone || '' }}</div>
      </template>

      <template #cell-progress="{ item }">
        <div class="fw-semibold">
          {{ formatTzs(item.amount_paid) }} / {{ formatTzs(item.total_amount) }}
        </div>
        <div class="small text-muted">
          {{ item.paid_count || 0 }} of {{ item.total_shares || 0 }} friends paid ({{ item.split_mode }})
        </div>
      </template>

      <template #cell-status="{ item }">
        <b-badge :variant="humanizeStatus(item.status).variant">
          {{ humanizeStatus(item.status).label }}
        </b-badge>
      </template>

      <template #cell-actions="{ item }">
        <KkooRowActions
          :primary="{ label: 'Inspect shares', variant: 'outline-primary', onClick: () => inspectSplit(item as unknown as AdminEventSplitRow) }"
        />
      </template>
    </KkooAdminTable>

    <!-- Create Event + Group Packages Modal -->
    <b-modal v-model="showEventForm" title="Add Discover Event & Packages" size="lg" hide-footer>
      <p class="text-muted small">Add event details, cover photo, and one or more single tickets or group packages.</p>
      <b-form-group label="Event name" class="mb-2">
        <b-form-input v-model="form.title" placeholder="Sunday live at the waterfront" />
      </b-form-group>
      <b-row class="g-2 mb-2">
        <b-col md="6">
          <b-form-group label="Starts">
            <b-form-input v-model="form.starts_local" type="datetime-local" />
          </b-form-group>
        </b-col>
        <b-col md="6">
          <b-form-group label="Ends">
            <b-form-input v-model="form.ends_local" type="datetime-local" />
          </b-form-group>
        </b-col>
      </b-row>
      <b-row class="g-2 mb-2">
        <b-col md="5">
          <b-form-group label="Venue">
            <b-form-input v-model="form.venue_name" placeholder="Mlimani City Hall" />
          </b-form-group>
        </b-col>
        <b-col md="4">
          <b-form-group label="City">
            <b-form-input v-model="form.city" />
          </b-form-group>
        </b-col>
        <b-col md="3">
          <b-form-group label="Category">
            <b-form-select v-model="form.category" :options="categoryOptions" />
          </b-form-group>
        </b-col>
      </b-row>
      <b-form-group label="Short summary" class="mb-2">
        <b-form-textarea v-model="form.summary" rows="2" placeholder="What should attendees expect?" />
      </b-form-group>
      <b-form-group label="Cover photo" class="mb-3">
        <img v-if="coverPreview" :src="coverPreview" alt="Cover preview" class="event-cover-preview mb-2" />
        <input type="file" accept="image/*" class="form-control" @change="onCoverChange" />
      </b-form-group>

      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <span class="fw-bold small">Tickets &amp; Group Packages</span>
        <div class="d-flex gap-2">
          <b-button size="sm" variant="outline-secondary" @click="addTicketClass(false)">+ Single ticket</b-button>
          <b-button size="sm" variant="outline-primary" @click="addTicketClass(true)">+ Group package</b-button>
        </div>
      </div>

      <div v-for="(tc, idx) in form.ticket_classes" :key="idx" class="border rounded-3 p-3 mb-2">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <div class="d-flex align-items-center gap-2">
            <span class="fw-semibold small">{{ tc.name || `Tier ${idx + 1}` }}</span>
            <b-badge v-if="tc.is_group_package" variant="primary" pill>Group of {{ tc.group_size }}</b-badge>
          </div>
          <b-button v-if="form.ticket_classes.length > 1" size="sm" variant="outline-danger" @click="form.ticket_classes.splice(idx, 1)">
            Remove
          </b-button>
        </div>
        <b-row class="g-2 mb-2">
          <b-col md="5">
            <b-form-input v-model="tc.name" :placeholder="tc.is_group_package ? 'VIP Table for 4' : 'General Admission'" />
          </b-col>
          <b-col md="4">
            <b-form-input v-model.number="tc.price" type="number" min="0" placeholder="Total Price (TZS)" />
          </b-col>
          <b-col md="3">
            <b-form-input v-model.number="tc.capacity" type="number" min="1" :placeholder="tc.is_group_package ? 'Packages' : 'Seats'" />
          </b-col>
        </b-row>
        <div class="d-flex flex-wrap align-items-center gap-3 mb-2 small">
          <b-form-checkbox v-model="tc.is_group_package" switch>Group package</b-form-checkbox>
          <b-form-checkbox v-model="tc.allow_bill_split" switch>Allow bill split with friends</b-form-checkbox>
          <div v-if="tc.is_group_package" class="d-flex align-items-center gap-2">
            <span class="text-muted">People included:</span>
            <b-form-input v-model.number="tc.group_size" type="number" min="2" max="20" size="sm" style="width: 72px;" />
            <span v-if="tc.price > 0 && tc.group_size >= 2" class="text-success fw-semibold">
              ≈ {{ formatTzs(tc.price / tc.group_size) }} / person
            </span>
          </div>
        </div>
        <b-form-input
          v-if="tc.is_group_package"
          v-model="tc.package_includes"
          size="sm"
          placeholder="What's included? e.g. Reserved table for 4, 1 bottle, fast-track entry"
        />
      </div>

      <b-form-checkbox v-model="form.is_featured" class="my-2">Feature at the top of Discover</b-form-checkbox>

      <div class="d-flex justify-content-end gap-2 mt-3">
        <b-button variant="outline-secondary" @click="showEventForm = false">Cancel</b-button>
        <b-button variant="primary" :disabled="saving" @click="createEvent">
          {{ saving ? 'Publishing…' : 'Publish event' }}
        </b-button>
      </div>
    </b-modal>

    <!-- Add Group Package / Tier to Existing Event Modal -->
    <b-modal v-model="showAddTierModal" :title="`Add Package / Tier — ${tierEvent?.title || ''}`" hide-footer>
      <b-form-group label="Package or tier name" class="mb-2">
        <b-form-input v-model="newTier.name" placeholder="e.g. Squad Pass (5 Friends)" />
      </b-form-group>
      <b-row class="g-2 mb-2">
        <b-col md="6">
          <b-form-group label="Total price (TZS)">
            <b-form-input v-model.number="newTier.price" type="number" min="1" />
          </b-form-group>
        </b-col>
        <b-col md="6">
          <b-form-group label="Available quantity">
            <b-form-input v-model.number="newTier.capacity" type="number" min="1" />
          </b-form-group>
        </b-col>
      </b-row>
      <div class="d-flex flex-wrap gap-3 mb-2">
        <b-form-checkbox v-model="newTier.is_group_package" switch>Group package</b-form-checkbox>
        <b-form-checkbox v-model="newTier.allow_bill_split" switch>Allow bill splitting</b-form-checkbox>
      </div>
      <b-form-group v-if="newTier.is_group_package" label="People in group" class="mb-2">
        <b-form-input v-model.number="newTier.group_size" type="number" min="2" max="20" />
        <small v-if="newTier.price > 0 && newTier.group_size >= 2" class="text-success">
          {{ formatTzs(newTier.price / newTier.group_size) }} per person
        </small>
      </b-form-group>
      <b-form-group label="Package includes / perks" class="mb-3">
        <b-form-textarea v-model="newTier.package_includes" rows="2" placeholder="e.g. Reserved lounge table, welcome drinks, priority entry" />
      </b-form-group>
      <div class="d-flex justify-content-end gap-2">
        <b-button variant="outline-secondary" @click="showAddTierModal = false">Cancel</b-button>
        <b-button variant="primary" :disabled="savingTier" @click="submitAddTier">
          {{ savingTier ? 'Saving…' : 'Add package' }}
        </b-button>
      </div>
    </b-modal>

    <!-- Inspect Split Bill Shares Modal -->
    <b-modal v-model="showSplitModal" :title="`Split Bill ${selectedSplit?.share_code || ''}`" size="lg" hide-footer>
      <div v-if="selectedSplit">
        <div class="border rounded-3 p-3 mb-3 bg-light d-flex flex-wrap justify-content-between gap-2">
          <div>
            <div class="fw-bold">{{ selectedSplit.event?.title || 'Event' }}</div>
            <div class="small text-muted">{{ selectedSplit.ticket_class?.name || 'Ticket' }}</div>
          </div>
          <div class="text-end">
            <div class="fw-bold">{{ formatTzs(selectedSplit.amount_paid) }} / {{ formatTzs(selectedSplit.total_amount) }}</div>
            <b-badge :variant="humanizeStatus(selectedSplit.status).variant">
              {{ humanizeStatus(selectedSplit.status).label }}
            </b-badge>
          </div>
        </div>
        <table class="table table-sm align-middle mb-0">
          <thead>
            <tr>
              <th>Participant</th>
              <th>Phone</th>
              <th>Share</th>
              <th>Status</th>
              <th>Paid</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="sh in selectedSplit.shares || []" :key="sh.id">
              <td class="fw-semibold">
                {{ sh.name }}
                <b-badge v-if="sh.is_host" variant="light" class="text-dark border ms-1">Host</b-badge>
              </td>
              <td class="small text-muted">{{ sh.phone || '—' }}</td>
              <td class="fw-semibold">{{ formatTzs(sh.amount) }}</td>
              <td>
                <b-badge :variant="humanizeStatus(sh.status).variant">
                  {{ humanizeStatus(sh.status).label }}
                </b-badge>
              </td>
              <td class="small text-muted">{{ sh.paid_at ? formatRelativeTime(sh.paid_at) : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import KkooAdminTable, { type AdminTableColumn, type StatusTab } from '@/components/admin/KkooAdminTable.vue'
import KkooRowActions from '@/components/admin/KkooRowActions.vue'
import {
  discoverEventsAdminApi,
  type AdminEventSplitRow,
  type PlatformEventRow,
} from '@/api/events'
import { formatApiError } from '@/utils/formatApiError'
import { resolveAssetUrl } from '@/utils/assetUrl'
import { formatExactDateTime, formatRelativeTime, formatTzs, humanizeStatus } from '@/utils/humanFormat'

const loading = ref(false)
const splitsLoading = ref(false)
const saving = ref(false)
const savingTier = ref(false)
const checkingIn = ref(false)
const error = ref('')
const success = ref('')
const events = ref<PlatformEventRow[]>([])
const splits = ref<AdminEventSplitRow[]>([])
const eventStatusFilter = ref('')
const splitStatusFilter = ref('')
const checkInCode = ref('')
const coverFile = ref<File | null>(null)
const coverPreview = ref('')
const showEventForm = ref(false)

const rowCoverInput = ref<HTMLInputElement | null>(null)
const coverTargetEvent = ref<PlatformEventRow | null>(null)

const showAddTierModal = ref(false)
const tierEvent = ref<PlatformEventRow | null>(null)
const newTier = reactive({
  name: '',
  price: 100000,
  capacity: 25,
  is_group_package: true,
  group_size: 4,
  allow_bill_split: true,
  package_includes: '',
})

const showSplitModal = ref(false)
const selectedSplit = ref<AdminEventSplitRow | null>(null)

const categoryOptions = [
  { value: 'music', text: 'Music' },
  { value: 'sports', text: 'Sports' },
  { value: 'food', text: 'Food' },
  { value: 'business', text: 'Business' },
  { value: 'arts', text: 'Arts' },
  { value: 'community', text: 'Community' },
]

const eventColumns: AdminTableColumn[] = [
  { key: 'title', label: 'Event & venue', sortable: true },
  { key: 'packages', label: 'Tickets & group packages' },
  { key: 'starts_at', label: 'Starts', sortable: true },
  { key: 'status', label: 'Status', sortable: true },
  { key: 'actions', label: 'Actions', align: 'right' },
]

const splitColumns: AdminTableColumn[] = [
  { key: 'share_code', label: 'Split code', sortable: true, sortValue: (r) => String(r.created_at ?? '') },
  { key: 'event', label: 'Event & package' },
  { key: 'host', label: 'Host' },
  { key: 'progress', label: 'Bill progress', sortable: true, sortValue: (r) => Number(r.amount_paid ?? 0) },
  { key: 'status', label: 'Status', sortable: true },
  { key: 'actions', label: 'Actions', align: 'right' },
]

const eventStatusTabs = computed<StatusTab[]>(() => {
  const counts: Record<string, number> = {}
  for (const ev of events.value) {
    const s = String(ev.status ?? '').toLowerCase()
    counts[s] = (counts[s] ?? 0) + 1
  }
  return [
    { value: '', label: 'All', count: events.value.length },
    { value: 'published', label: 'Published', count: counts.published ?? 0 },
    { value: 'draft', label: 'Draft', count: counts.draft ?? 0 },
    { value: 'ended', label: 'Ended', count: counts.ended ?? 0 },
  ]
})

const splitStatusTabs = computed<StatusTab[]>(() => {
  const counts: Record<string, number> = {}
  for (const sp of splits.value) {
    const s = String(sp.status ?? '').toLowerCase()
    counts[s] = (counts[s] ?? 0) + 1
  }
  return [
    { value: '', label: 'All', count: splits.value.length },
    { value: 'open', label: 'Open', count: counts.open ?? 0 },
    { value: 'partially_paid', label: 'Partially paid', count: counts.partially_paid ?? 0 },
    { value: 'completed', label: 'Completed', count: counts.completed ?? 0 },
  ]
})

type TicketDraft = {
  name: string
  price: number
  capacity: number
  is_group_package: boolean
  group_size: number
  allow_bill_split: boolean
  package_includes: string
  gift_card_amount: number
  attendance_bonus_points: number
}

const form = reactive({
  title: '',
  summary: '',
  category: 'music',
  city: 'Dar es Salaam',
  venue_name: '',
  organizer_name: 'KkooApp',
  starts_local: '',
  ends_local: '',
  is_featured: false,
  ticket_classes: [
    {
      name: 'General Admission',
      price: 20000,
      capacity: 200,
      is_group_package: false,
      group_size: 1,
      allow_bill_split: true,
      package_includes: '',
      gift_card_amount: 0,
      attendance_bonus_points: 100,
    },
    {
      name: 'VIP Group Table (4 People)',
      price: 120000,
      capacity: 30,
      is_group_package: true,
      group_size: 4,
      allow_bill_split: true,
      package_includes: 'Reserved table for 4, fast-track entry, welcome drinks',
      gift_card_amount: 0,
      attendance_bonus_points: 200,
    },
  ] as TicketDraft[],
})

function openCreate() {
  showEventForm.value = true
}

function addTicketClass(isGroup: boolean) {
  form.ticket_classes.push({
    name: isGroup ? 'Squad Pass (4 People)' : '',
    price: isGroup ? 100000 : 15000,
    capacity: isGroup ? 25 : 100,
    is_group_package: isGroup,
    group_size: isGroup ? 4 : 1,
    allow_bill_split: true,
    package_includes: '',
    gift_card_amount: 0,
    attendance_bonus_points: 100,
  })
}

function openAddTier(item: PlatformEventRow) {
  tierEvent.value = item
  newTier.name = ''
  newTier.price = 100000
  newTier.capacity = 25
  newTier.is_group_package = true
  newTier.group_size = 4
  newTier.allow_bill_split = true
  newTier.package_includes = ''
  showAddTierModal.value = true
}

async function submitAddTier() {
  if (!tierEvent.value || !newTier.name.trim() || newTier.price <= 0) return
  savingTier.value = true
  error.value = ''
  try {
    await discoverEventsAdminApi.createTicketClass(tierEvent.value.slug || String(tierEvent.value.id), {
      name: newTier.name.trim(),
      price: newTier.price,
      capacity: newTier.capacity,
      currency: 'TZS',
      is_group_package: newTier.is_group_package,
      group_size: newTier.is_group_package ? Math.max(2, newTier.group_size) : 1,
      allow_bill_split: newTier.allow_bill_split,
      package_includes: newTier.package_includes.trim(),
      benefits: newTier.package_includes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    })
    showAddTierModal.value = false
    success.value = `Added “${newTier.name.trim()}” to ${tierEvent.value.title}.`
    await loadEvents()
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to add ticket package')
  } finally {
    savingTier.value = false
  }
}

function inspectSplit(row: AdminEventSplitRow) {
  selectedSplit.value = row
  showSplitModal.value = true
}

function coverUrl(item: PlatformEventRow) {
  return resolveAssetUrl(item.cover_image ?? '')
}

function onCoverChange(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  coverFile.value = file
  coverPreview.value = file ? URL.createObjectURL(file) : ''
}

function triggerCoverUpload(item: PlatformEventRow) {
  coverTargetEvent.value = item
  rowCoverInput.value?.click()
}

async function onHiddenCoverSelected(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  const item = coverTargetEvent.value
  if (!file || !item) return
  error.value = ''
  try {
    const fd = new FormData()
    fd.append('cover_image', file)
    await discoverEventsAdminApi.updateWithCover(item.slug || String(item.id), fd)
    success.value = `Cover updated for “${item.title}”.`
    await loadEvents()
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to update cover')
  }
}

function toRfc3339(local: string) {
  return local ? new Date(local).toISOString() : ''
}

async function loadEvents() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await discoverEventsAdminApi.list()
    events.value = data?.results ?? []
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to load events')
  } finally {
    loading.value = false
  }
}

async function loadSplits() {
  splitsLoading.value = true
  try {
    const { data } = await discoverEventsAdminApi.listSplits()
    splits.value = data?.results ?? []
  } catch {
    splits.value = []
  } finally {
    splitsLoading.value = false
  }
}

async function loadAll() {
  await Promise.all([loadEvents(), loadSplits()])
}

async function createEvent() {
  if (!form.title.trim() || !form.starts_local || !form.ends_local) {
    error.value = 'Title, start, and end are required'
    return
  }
  if (!coverFile.value) {
    error.value = 'Add a cover photo for this event'
    return
  }
  saving.value = true
  error.value = ''
  success.value = ''
  try {
    const fd = new FormData()
    fd.append('title', form.title.trim())
    fd.append('summary', form.summary.trim())
    fd.append('category', form.category)
    fd.append('city', form.city.trim() || 'Dar es Salaam')
    fd.append('venue_name', form.venue_name.trim())
    fd.append('organizer_name', form.organizer_name.trim())
    fd.append('starts_at', toRfc3339(form.starts_local))
    fd.append('ends_at', toRfc3339(form.ends_local))
    fd.append('is_featured', form.is_featured ? 'true' : 'false')
    fd.append('status', 'published')
    fd.append(
      'ticket_classes',
      JSON.stringify(
        form.ticket_classes
          .filter((t) => t.name.trim() && t.price > 0 && t.capacity > 0)
          .map((t) => ({
            name: t.name.trim(),
            price: t.price,
            capacity: t.capacity,
            currency: 'TZS',
            is_group_package: t.is_group_package,
            group_size: t.is_group_package ? Math.max(2, t.group_size || 2) : 1,
            allow_bill_split: t.allow_bill_split,
            package_includes: t.package_includes.trim(),
            gift_card_amount: t.gift_card_amount || 0,
            attendance_bonus_points: t.attendance_bonus_points || 100,
            benefits: t.package_includes
              ? t.package_includes.split(',').map((s) => s.trim()).filter(Boolean)
              : [],
          })),
      ),
    )
    fd.append('cover_image', coverFile.value)
    await discoverEventsAdminApi.createWithCover(fd)
    success.value = 'Event & group packages published on Discover.'
    form.title = ''
    form.summary = ''
    form.venue_name = ''
    form.starts_local = ''
    form.ends_local = ''
    coverFile.value = null
    coverPreview.value = ''
    showEventForm.value = false
    await loadEvents()
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to create event')
  } finally {
    saving.value = false
  }
}

async function publish(item: PlatformEventRow) {
  error.value = ''
  try {
    await discoverEventsAdminApi.update(item.slug || String(item.id), { status: 'published' })
    success.value = `Published “${item.title}”.`
    await loadEvents()
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Failed to publish')
  }
}

async function doCheckIn() {
  checkingIn.value = true
  error.value = ''
  success.value = ''
  try {
    const { data } = await discoverEventsAdminApi.checkIn(checkInCode.value.trim())
    success.value = data?.message
      ? `${data.message}${data.attendance_points_awarded ? ` (+${data.attendance_points_awarded} pts)` : ''}`
      : 'Checked in'
    checkInCode.value = ''
  } catch (e: unknown) {
    error.value = formatApiError(e, 'Check-in failed')
  } finally {
    checkingIn.value = false
  }
}

onMounted(loadAll)
</script>

<style scoped>
.event-cover-preview {
  display: block;
  width: min(100%, 28rem);
  max-height: 10rem;
  object-fit: cover;
  border-radius: 0.5rem;
  border: 1px solid var(--bs-border-color, #dee2e6);
}
.event-cover-thumb {
  width: 4.5rem;
  height: 2.5rem;
  object-fit: cover;
  border-radius: 0.35rem;
  border: 1px solid var(--bs-border-color, #dee2e6);
}
</style>
