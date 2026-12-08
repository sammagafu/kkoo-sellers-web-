<template>
  <VerticalLayout>
    <b-row>
      <b-col>
        <b-card title="Machine Learning Insights">
          <p class="text-muted">
            Campaign segments (k-means RFM), geo hotspots (DBSCAN), and product co-purchase. Sync runs offline jobs; this page reads results.
          </p>
          <div class="d-flex flex-wrap gap-2 mb-3">
            <b-button variant="primary" size="sm" :disabled="syncing" @click="syncAll">
              {{ syncing ? 'Syncing…' : 'Sync all' }}
            </b-button>
            <b-button variant="outline-secondary" size="sm" :disabled="syncing" @click="syncKinds('segments')">
              Sync segments
            </b-button>
            <b-button variant="outline-secondary" size="sm" :disabled="syncing" @click="syncKinds('hotspots')">
              Sync hotspots
            </b-button>
            <b-button variant="outline-secondary" size="sm" :disabled="syncing" @click="syncKinds('copurchase')">
              Sync co-purchase
            </b-button>
            <b-button variant="outline-primary" size="sm" @click="refresh">Refresh</b-button>
          </div>
          <p v-if="syncSummary" class="small text-muted mb-2">{{ syncSummary }}</p>
          <p v-if="error" class="text-danger">{{ error }}</p>

          <b-tabs v-model="tab" class="mt-2">
            <b-tab title="Segments" active>
              <b-table v-if="segments.length" :items="segments" :fields="segmentFields" striped responsive class="mt-3">
                <template #cell(actions)="row">
                  <b-button size="sm" variant="outline-primary" @click="openMembers(row.item)">Members</b-button>
                </template>
              </b-table>
              <p v-else-if="loading" class="text-muted mt-3">Loading…</p>
              <EmptyState v-else title="No segments" message="Run Sync segments after you have orders." />
            </b-tab>
            <b-tab title="Hotspots">
              <b-table v-if="hotspots.length" :items="hotspots" :fields="hotspotFields" striped responsive class="mt-3" />
              <p v-else-if="loading" class="text-muted mt-3">Loading…</p>
              <EmptyState v-else title="No hotspots" message="Needs geo cell metrics, then Sync hotspots." />
            </b-tab>
            <b-tab title="Co-purchase">
              <div class="d-flex flex-wrap gap-2 mt-3 mb-2">
                <b-form-input
                  v-model="productIdFilter"
                  type="number"
                  placeholder="Product ID (optional)"
                  class="w-auto"
                  style="max-width: 180px"
                />
                <b-button size="sm" variant="outline-primary" @click="loadCoPurchase">Load edges</b-button>
              </div>
              <b-table v-if="edges.length" :items="edges" :fields="edgeFields" striped responsive />
              <p v-else-if="loading" class="text-muted">Loading…</p>
              <EmptyState v-else title="No edges" message="Sync co-purchase, then filter by product if needed." />
            </b-tab>
            <b-tab title="Runs">
              <b-table v-if="runs.length" :items="runs" :fields="runFields" striped responsive class="mt-3">
                <template #cell(created_at)="row">
                  <span :title="formatExactDateTime(row.item.created_at)">{{ formatRelativeTime(row.item.created_at) }}</span>
                </template>
                <template #cell(finished_at)="row">
                  <span :title="formatExactDateTime(row.item.finished_at)">{{ row.item.finished_at ? formatRelativeTime(row.item.finished_at) : '—' }}</span>
                </template>
              </b-table>
              <p v-else-if="loading" class="text-muted mt-3">Loading…</p>
              <EmptyState v-else title="No runs" message="Sync to create job history." />
            </b-tab>
          </b-tabs>
        </b-card>
      </b-col>
    </b-row>

    <b-modal v-model="showMembers" :title="membersTitle" size="lg" ok-only>
      <b-table v-if="members.length" :items="members" :fields="memberFields" striped responsive small />
      <p v-else class="text-muted">No members</p>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import EmptyState from '@/components/EmptyState.vue'
import { onMounted, ref } from 'vue'
import { formatExactDateTime, formatRelativeTime } from '@/utils/humanFormat'
import {
  mlInsightsAdminApi,
  type MlBuyerSegment,
  type MlGeoHotspot,
  type MlInsightRun,
  type MlSegmentMember,
  type ProductCoPurchaseEdge,
} from '@/api/mlInsights'

const tab = ref(0)
const loading = ref(false)
const syncing = ref(false)
const error = ref('')
const syncSummary = ref('')
const segments = ref<MlBuyerSegment[]>([])
const hotspots = ref<MlGeoHotspot[]>([])
const edges = ref<ProductCoPurchaseEdge[]>([])
const runs = ref<MlInsightRun[]>([])
const productIdFilter = ref('')
const showMembers = ref(false)
const members = ref<MlSegmentMember[]>([])
const membersTitle = ref('Segment members')

const segmentFields = [
  { key: 'id', label: 'ID' },
  { key: 'label', label: 'Label' },
  { key: 'cluster_index', label: 'Cluster' },
  { key: 'member_count', label: 'Members' },
  { key: 'campaign_segment_id', label: 'Campaign seg' },
  { key: 'actions', label: '' },
]
const hotspotFields = [
  { key: 'id', label: 'ID' },
  { key: 'cluster_index', label: 'Cluster' },
  { key: 'center_lat', label: 'Lat' },
  { key: 'center_lng', label: 'Lng' },
  { key: 'cell', label: 'Cell' },
  { key: 'member_count', label: 'Cells' },
  { key: 'event_count', label: 'Events' },
  { key: 'actor_type', label: 'Actor' },
  { key: 'event_type', label: 'Event' },
]
const edgeFields = [
  { key: 'product_id', label: 'Product' },
  { key: 'related_product_id', label: 'Also bought' },
  { key: 'pair_count', label: 'Pairs' },
  { key: 'confidence', label: 'Confidence' },
  { key: 'lift', label: 'Lift' },
]
const runFields = [
  { key: 'id', label: 'ID' },
  { key: 'kind', label: 'Kind' },
  { key: 'scope', label: 'Scope' },
  { key: 'status', label: 'Status' },
  { key: 'created_at', label: 'Started' },
  { key: 'finished_at', label: 'Finished' },
  { key: 'error_text', label: 'Error' },
]
const memberFields = [
  { key: 'user_id', label: 'User' },
  { key: 'recency_days', label: 'Recency' },
  { key: 'frequency', label: 'Freq' },
  { key: 'monetary', label: 'Monetary' },
  { key: 'avg_order_value', label: 'Average Order Value' },
  { key: 'distance', label: 'Distance' },
]

async function refresh() {
  loading.value = true
  error.value = ''
  try {
    const [s, h, r] = await Promise.all([
      mlInsightsAdminApi.listSegments(),
      mlInsightsAdminApi.listHotspots(),
      mlInsightsAdminApi.listRuns(),
    ])
    segments.value = s.data.segments ?? []
    hotspots.value = h.data.hotspots ?? []
    runs.value = r.data.runs ?? []
    await loadCoPurchase()
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Failed to load'
  } finally {
    loading.value = false
  }
}

async function loadCoPurchase() {
  const pid = Number(productIdFilter.value)
  const { data } = await mlInsightsAdminApi.listCoPurchase({
    product_id: Number.isFinite(pid) && pid > 0 ? pid : undefined,
    limit: 100,
  })
  edges.value = data.edges ?? []
}

async function syncKinds(kinds: string) {
  syncing.value = true
  syncSummary.value = ''
  error.value = ''
  try {
    const { data } = await mlInsightsAdminApi.sync({ kinds })
    const parts = (data.results ?? []).map((r) => `${r.kind}:${r.status}`)
    syncSummary.value = `Synced ${data.synced_at || ''}: ${parts.join(', ') || 'ok'}`
    await refresh()
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Sync failed'
  } finally {
    syncing.value = false
  }
}

async function syncAll() {
  await syncKinds('segments,hotspots,copurchase')
}

async function openMembers(seg: MlBuyerSegment) {
  membersTitle.value = `${seg.label || 'Segment'} (#${seg.id})`
  showMembers.value = true
  members.value = []
  try {
    const { data } = await mlInsightsAdminApi.listSegmentMembers(seg.id, { limit: 200 })
    members.value = data.members ?? []
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Failed to load members'
  }
}

onMounted(() => {
  void refresh()
})
</script>
