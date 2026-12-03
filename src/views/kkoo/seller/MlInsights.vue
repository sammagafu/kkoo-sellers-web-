<template>
  <VerticalLayout>
    <b-row>
      <b-col>
        <b-card title="Buyer insights">
          <p class="text-muted">
            Your buyer segments (RFM clusters) and products often bought together. Sync after you have repeat orders.
          </p>
          <div class="d-flex flex-wrap gap-2 mb-3">
            <b-button variant="primary" size="sm" :disabled="syncing" @click="syncAll">
              {{ syncing ? 'Syncing…' : 'Sync now' }}
            </b-button>
            <b-button variant="outline-primary" size="sm" @click="refresh">Refresh</b-button>
          </div>
          <p v-if="syncSummary" class="small text-muted mb-2">{{ syncSummary }}</p>
          <p v-if="error" class="text-danger">{{ error }}</p>

          <b-tabs class="mt-2">
            <b-tab title="Segments" active>
              <b-table v-if="segments.length" :items="segments" :fields="segmentFields" striped responsive class="mt-3">
                <template #cell(actions)="row">
                  <b-button size="sm" variant="outline-primary" @click="openMembers(row.item)">Members</b-button>
                </template>
              </b-table>
              <p v-else-if="loading" class="text-muted mt-3">Loading…</p>
              <EmptyState v-else title="No segments" message="Sync after buyers place repeat orders." />
            </b-tab>
            <b-tab title="Also bought">
              <div class="d-flex flex-wrap gap-2 mt-3 mb-2">
                <b-form-input
                  v-model="productIdFilter"
                  type="number"
                  placeholder="Product ID (optional)"
                  class="w-auto"
                  style="max-width: 180px"
                />
                <b-button size="sm" variant="outline-primary" @click="loadCoPurchase">Load</b-button>
              </div>
              <b-table v-if="edges.length" :items="edges" :fields="edgeFields" striped responsive />
              <EmptyState v-else title="No co-purchase edges" message="Sync, then optionally filter by product." />
            </b-tab>
            <b-tab title="Hotspots">
              <p class="text-muted small mt-3 mb-2">Platform delivery demand clusters (read-only). Useful for staffing and coverage.</p>
              <b-table v-if="hotspots.length" :items="hotspots" :fields="hotspotFields" striped responsive />
              <EmptyState v-else title="No hotspots" message="Ask platform admin to sync geo hotspots, then refresh." />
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
import {
  mlInsightsSellerApi,
  type MlBuyerSegment,
  type MlGeoHotspot,
  type MlSegmentMember,
  type ProductCoPurchaseEdge,
} from '@/api/mlInsights'

const loading = ref(false)
const syncing = ref(false)
const error = ref('')
const syncSummary = ref('')
const segments = ref<MlBuyerSegment[]>([])
const edges = ref<ProductCoPurchaseEdge[]>([])
const hotspots = ref<MlGeoHotspot[]>([])
const productIdFilter = ref('')
const showMembers = ref(false)
const members = ref<MlSegmentMember[]>([])
const membersTitle = ref('Segment members')

const segmentFields = [
  { key: 'id', label: 'ID' },
  { key: 'label', label: 'Label' },
  { key: 'cluster_index', label: 'Cluster' },
  { key: 'member_count', label: 'Members' },
  { key: 'actions', label: '' },
]
const edgeFields = [
  { key: 'product_id', label: 'Product' },
  { key: 'related_product_id', label: 'Also bought' },
  { key: 'pair_count', label: 'Pairs' },
  { key: 'confidence', label: 'Confidence' },
  { key: 'lift', label: 'Lift' },
]
const hotspotFields = [
  { key: 'actor_type', label: 'Actor' },
  { key: 'event_type', label: 'Event' },
  { key: 'cell', label: 'Cell' },
  { key: 'member_count', label: 'Cells' },
  { key: 'event_count', label: 'Events' },
  { key: 'center_lat', label: 'Lat' },
  { key: 'center_lng', label: 'Lng' },
]
const memberFields = [
  { key: 'user_id', label: 'User' },
  { key: 'recency_days', label: 'Recency' },
  { key: 'frequency', label: 'Freq' },
  { key: 'monetary', label: 'Monetary' },
  { key: 'avg_order_value', label: 'Average Order Value' },
]

async function refresh() {
  loading.value = true
  error.value = ''
  try {
    const [{ data }, hot] = await Promise.all([
      mlInsightsSellerApi.listSegments(),
      mlInsightsSellerApi.listHotspots(),
    ])
    segments.value = data.segments ?? []
    hotspots.value = hot.data.hotspots ?? []
    await loadCoPurchase()
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Failed to load'
  } finally {
    loading.value = false
  }
}

async function loadCoPurchase() {
  const pid = Number(productIdFilter.value)
  const { data } = await mlInsightsSellerApi.listCoPurchase({
    product_id: Number.isFinite(pid) && pid > 0 ? pid : undefined,
    limit: 100,
  })
  edges.value = data.edges ?? []
}

async function syncAll() {
  syncing.value = true
  syncSummary.value = ''
  error.value = ''
  try {
    const { data } = await mlInsightsSellerApi.sync({ kinds: 'segments,copurchase' })
    const parts = (data.results ?? []).map((r) => `${r.kind}:${r.status}`)
    syncSummary.value = `Synced: ${parts.join(', ') || 'ok'}`
    await refresh()
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Sync failed'
  } finally {
    syncing.value = false
  }
}

async function openMembers(seg: MlBuyerSegment) {
  membersTitle.value = `${seg.label || 'Segment'} (#${seg.id})`
  showMembers.value = true
  members.value = []
  try {
    const { data } = await mlInsightsSellerApi.listSegmentMembers(seg.id, { limit: 200 })
    members.value = data.members ?? []
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Failed to load members'
  }
}

onMounted(() => {
  void refresh()
})
</script>
