<template>
  <b-card class="kkoo-admin-table-card">
    <!-- Header -->
    <div class="d-flex flex-wrap align-items-start justify-content-between gap-2 mb-3">
      <div>
        <h4 class="mb-1 fw-bold">{{ title }}</h4>
        <p v-if="subtitle" class="text-muted small mb-0">{{ subtitle }}</p>
      </div>
      <div class="d-flex flex-wrap align-items-center gap-2">
        <slot name="header-badges" />
        <slot name="toolbar-actions" />
      </div>
    </div>

    <!-- Status Filter Pills -->
    <div v-if="statusTabs?.length" class="kkoo-status-pills d-flex flex-wrap gap-1 mb-3" role="tablist">
      <button
        v-for="tab in statusTabs"
        :key="tab.value"
        type="button"
        class="kkoo-status-pill"
        :class="{ 'kkoo-status-pill--active': activeStatus === tab.value }"
        @click="selectStatus(tab.value)"
      >
        <span>{{ tab.label }}</span>
        <span v-if="tab.count != null" class="kkoo-status-pill__count">{{ tab.count }}</span>
      </button>
    </div>

    <!-- Search, Extra Filters & Admin Utilities -->
    <div class="kkoo-table-toolbar d-flex flex-wrap align-items-center gap-2 mb-3">
      <div v-if="searchable" class="kkoo-table-search position-relative">
        <Icon icon="solar:magnifer-linear" class="kkoo-table-search__icon" width="16" height="16" />
        <b-form-input
          v-model="localSearch"
          size="sm"
          :placeholder="searchPlaceholder || t('chrome.searchPlaceholder')"
          class="kkoo-table-search__input"
          @keyup.enter="emit('search', localSearch)"
        />
        <button
          v-if="localSearch"
          type="button"
          class="kkoo-table-search__clear"
          aria-label="Clear search"
          @click="clearSearch"
        >
          ×
        </button>
      </div>

      <slot name="filters" />

      <div class="d-flex flex-wrap align-items-center gap-2 ms-auto">
        <b-form-select
          v-if="sortableColumns.length"
          v-model="sortKey"
          size="sm"
          class="w-auto"
          :options="sortSelectOptions"
          aria-label="Sort by"
        />
        <b-button
          v-if="sortKey"
          size="sm"
          variant="outline-secondary"
          :title="sortDir === 'asc' ? t('chrome.asc') : t('chrome.desc')"
          @click="toggleSortDir"
        >
          {{ sortDir === 'asc' ? t('chrome.asc') : t('chrome.desc') }}
        </b-button>
        <b-button
          v-if="exportable && processedItems.length"
          size="sm"
          variant="outline-secondary"
          @click="handleExportCsv"
        >
          {{ t('chrome.exportCsv') }}
        </b-button>
        <b-button
          size="sm"
          variant="outline-primary"
          :disabled="loading"
          @click="emit('refresh')"
        >
          {{ loading ? t('chrome.refreshing') : t('chrome.refresh') }}
        </b-button>
      </div>
    </div>

    <b-alert v-if="error" variant="danger" show dismissible @dismissed="emit('clear-error')">
      {{ error }}
    </b-alert>

    <!-- Loading Skeleton -->
    <div v-if="loading && !items.length" class="py-4 text-center text-muted small">
      {{ t('chrome.loadingRecords') }}
    </div>

    <!-- Desktop Clean Table -->
    <template v-else-if="pagedItems.length">
      <div class="table-responsive d-none d-md-block">
        <table class="table table-hover align-middle kkoo-clean-table mb-0">
          <thead>
            <tr>
              <th
                v-for="col in columns"
                :key="col.key"
                :class="[
                  col.align === 'right' ? 'text-end' : col.align === 'center' ? 'text-center' : '',
                  col.sortable ? 'kkoo-clean-table__sortable' : '',
                ]"
                :style="col.width ? { width: col.width } : undefined"
                @click="col.sortable ? onHeaderSort(col.key) : undefined"
              >
                <span>{{ col.label }}</span>
                <span v-if="col.sortable && sortKey === col.key" class="ms-1 text-primary">
                  {{ sortDir === 'asc' ? '▲' : '▼' }}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, idx) in pagedItems" :key="rowKeyOf(item, idx)">
              <td
                v-for="col in columns"
                :key="col.key"
                :class="col.align === 'right' ? 'text-end' : col.align === 'center' ? 'text-center' : ''"
              >
                <slot :name="`cell-${col.key}`" :item="item" :index="idx">
                  <span :title="defaultCellTooltip(item, col.key)">
                    {{ formatDefaultCell(item, col.key) }}
                  </span>
                </slot>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Mobile Card List (auto-responsive on phones/tablets) -->
      <div class="d-md-none d-flex flex-column gap-2">
        <div
          v-for="(item, idx) in pagedItems"
          :key="'m-' + rowKeyOf(item, idx)"
          class="border rounded-3 p-3 kkoo-mobile-row-card"
        >
          <div v-for="col in mobileBodyColumns" :key="col.key" class="d-flex justify-content-between align-items-start gap-2 py-1 border-bottom kkoo-mobile-row-card__line">
            <span class="text-muted small fw-semibold flex-shrink-0">{{ col.label }}</span>
            <div class="text-end small">
              <slot :name="`cell-${col.key}`" :item="item" :index="idx">
                <span :title="defaultCellTooltip(item, col.key)">
                  {{ formatDefaultCell(item, col.key) }}
                </span>
              </slot>
            </div>
          </div>
          <div v-if="hasActionsColumn" class="pt-2 d-flex justify-content-end">
            <slot name="cell-actions" :item="item" :index="idx" />
          </div>
        </div>
      </div>

      <!-- Footer: Summary + Page Size + Pagination -->
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3 pt-2 border-top">
        <div class="d-flex align-items-center gap-2 small text-muted">
          <span>{{ t('chrome.showingRange', { start: rangeStart, end: rangeEnd, total: processedItems.length }) }}</span>
          <b-form-select
            v-model="localPageSize"
            size="sm"
            class="w-auto"
            :options="[
              { value: 10, text: t('chrome.perPage', { n: 10 }) },
              { value: 25, text: t('chrome.perPage', { n: 25 }) },
              { value: 50, text: t('chrome.perPage', { n: 50 }) },
              { value: 100, text: t('chrome.perPage', { n: 100 }) },
            ]"
            aria-label="Rows per page"
          />
        </div>
        <b-pagination
          v-if="processedItems.length > localPageSize"
          v-model="currentPage"
          :total-rows="processedItems.length"
          :per-page="localPageSize"
          size="sm"
          class="mb-0"
        />
      </div>
    </template>

    <EmptyState
      v-else
      :title="emptyTitle || t('chrome.noRecords')"
      :message="emptyMessage || t('chrome.adjustFilters')"
    />
  </b-card>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Icon } from '@iconify/vue'
import EmptyState from '@/components/EmptyState.vue'
import { exportToCsv } from '@/composables/useCsv'
import { formatExactDateTime, formatHumanDateTime, looksLikeIsoDate } from '@/utils/humanFormat'

export interface AdminTableColumn {
  key: string
  label: string
  sortable?: boolean
  align?: 'left' | 'center' | 'right'
  width?: string
  hideOnMobile?: boolean
  sortValue?: (item: Record<string, unknown>) => string | number
  exportValue?: (item: Record<string, unknown>) => string | number
}

export interface StatusTab {
  value: string
  label: string
  count?: number
}

const props = withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    items: Record<string, unknown>[]
    columns: AdminTableColumn[]
    rowKey?: string
    loading?: boolean
    error?: string
    emptyTitle?: string
    emptyMessage?: string
    searchable?: boolean
    searchPlaceholder?: string
    searchKeys?: string[]
    statusTabs?: StatusTab[]
    statusValue?: string
    statusField?: string
    defaultSortKey?: string
    defaultSortDir?: 'asc' | 'desc'
    pageSize?: number
    exportable?: boolean
    exportFilename?: string
    serverStatusFilter?: boolean
  }>(),
  {
    rowKey: 'id',
    loading: false,
    searchable: true,
    statusValue: '',
    statusField: 'status',
    defaultSortDir: 'desc',
    pageSize: 25,
    exportable: true,
    exportFilename: 'export.csv',
    serverStatusFilter: false,
  },
)

const emit = defineEmits<{
  (e: 'refresh'): void
  (e: 'search', q: string): void
  (e: 'update:statusValue', val: string): void
  (e: 'clear-error'): void
}>()

const localSearch = ref('')
const activeStatus = ref(props.statusValue)
const sortKey = ref(props.defaultSortKey || '')
const sortDir = ref<'asc' | 'desc'>(props.defaultSortDir)
const currentPage = ref(1)
const localPageSize = ref(props.pageSize)

watch(
  () => props.statusValue,
  (v) => {
    activeStatus.value = v
    currentPage.value = 1
  },
)

watch([localSearch, localPageSize], () => {
  currentPage.value = 1
})

function selectStatus(val: string) {
  activeStatus.value = val
  currentPage.value = 1
  emit('update:statusValue', val)
}

function clearSearch() {
  localSearch.value = ''
  emit('search', '')
}

const { t } = useI18n()
const sortableColumns = computed(() => props.columns.filter((c) => c.sortable))
const sortSelectOptions = computed(() => [
  { value: '', text: t('chrome.defaultOrder') },
  ...sortableColumns.value.map((c) => ({ value: c.key, text: t('chrome.sortBy', { label: c.label }) })),
])

function onHeaderSort(key: string) {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortDir.value = 'desc'
  }
}

function toggleSortDir() {
  sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
}

function readPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[part]
    }
    return undefined
  }, obj)
}

const processedItems = computed(() => {
  let list = [...props.items]

  if (!props.serverStatusFilter && activeStatus.value && activeStatus.value !== 'all') {
    const target = activeStatus.value.toLowerCase()
    list = list.filter((row) => String(readPath(row, props.statusField) ?? '').toLowerCase() === target)
  }

  const q = localSearch.value.trim().toLowerCase()
  if (q) {
    const keys = props.searchKeys?.length ? props.searchKeys : props.columns.map((c) => c.key)
    list = list.filter((row) =>
      keys.some((k) => {
        const v = readPath(row, k)
        if (v == null) return false
        if (typeof v === 'object') return JSON.stringify(v).toLowerCase().includes(q)
        return String(v).toLowerCase().includes(q)
      }),
    )
  }

  if (sortKey.value) {
    const col = props.columns.find((c) => c.key === sortKey.value)
    const dir = sortDir.value === 'asc' ? 1 : -1
    list.sort((a, b) => {
      const av = col?.sortValue ? col.sortValue(a) : readPath(a, sortKey.value)
      const bv = col?.sortValue ? col.sortValue(b) : readPath(b, sortKey.value)
      const an = typeof av === 'number' ? av : Number(av)
      const bn = typeof bv === 'number' ? bv : Number(bv)
      if (!Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== '') {
        return (an - bn) * dir
      }
      return String(av ?? '').localeCompare(String(bv ?? '')) * dir
    })
  }

  return list
})

const pagedItems = computed(() => {
  const start = (currentPage.value - 1) * localPageSize.value
  return processedItems.value.slice(start, start + localPageSize.value)
})

const rangeStart = computed(() => (processedItems.value.length ? (currentPage.value - 1) * localPageSize.value + 1 : 0))
const rangeEnd = computed(() => Math.min(currentPage.value * localPageSize.value, processedItems.value.length))

const hasActionsColumn = computed(() => props.columns.some((c) => c.key === 'actions'))
const mobileBodyColumns = computed(() => props.columns.filter((c) => c.key !== 'actions' && !c.hideOnMobile))

function formatDefaultCell(item: Record<string, unknown>, key: string): string {
  const val = readPath(item, key)
  if (val == null || val === '') return '—'
  if (looksLikeIsoDate(val)) return formatHumanDateTime(val)
  return String(val)
}

function defaultCellTooltip(item: Record<string, unknown>, key: string): string | undefined {
  const val = readPath(item, key)
  if (looksLikeIsoDate(val)) return formatExactDateTime(val)
  return undefined
}

function rowKeyOf(item: Record<string, unknown>, idx: number): string {
  const k = item[props.rowKey]
  return k != null ? String(k) : String(idx)
}

function handleExportCsv() {
  const exportCols = props.columns.filter((c) => c.key !== 'actions')
  const rows = processedItems.value.map((item) => {
    const out: Record<string, unknown> = {}
    for (const col of exportCols) {
      out[col.label] = col.exportValue ? col.exportValue(item) : readPath(item, col.key) ?? ''
    }
    return out
  })
  exportToCsv(rows, props.exportFilename)
}
</script>

<style scoped>
.kkoo-status-pill {
  border: 1px solid rgba(15, 23, 42, 0.12);
  background: transparent;
  color: inherit;
  border-radius: 999px;
  padding: 0.3rem 0.75rem;
  font-size: 0.8125rem;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  transition: all 0.15s ease;
}
.kkoo-status-pill:hover {
  border-color: var(--bs-primary);
}
.kkoo-status-pill--active {
  background: var(--bs-primary);
  border-color: var(--bs-primary);
  color: #fff;
}
.kkoo-status-pill__count {
  font-size: 0.72rem;
  padding: 0.05rem 0.4rem;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.08);
}
.kkoo-status-pill--active .kkoo-status-pill__count {
  background: rgba(255, 255, 255, 0.22);
  color: #fff;
}

.kkoo-table-search {
  min-width: 240px;
  max-width: 320px;
  flex: 1 1 240px;
}
.kkoo-table-search__icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: #64748b;
  pointer-events: none;
}
.kkoo-table-search__input {
  padding-left: 32px;
  padding-right: 26px;
}
.kkoo-table-search__clear {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  border: 0;
  background: transparent;
  font-size: 16px;
  line-height: 1;
  color: #64748b;
  cursor: pointer;
}

.kkoo-clean-table thead th {
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
  font-weight: 600;
  border-bottom-width: 1px;
  padding-top: 0.7rem;
  padding-bottom: 0.7rem;
  white-space: nowrap;
}
.kkoo-clean-table__sortable {
  cursor: pointer;
  user-select: none;
}
.kkoo-clean-table__sortable:hover {
  color: var(--bs-primary);
}
.kkoo-clean-table tbody td {
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
}

.kkoo-mobile-row-card__line:last-child {
  border-bottom: 0 !important;
}
</style>
