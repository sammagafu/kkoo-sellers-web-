<template>
  <VerticalLayout>
    <b-row class="mb-3">
      <b-col>
        <h4 class="mb-0">Shop offers</h4>
        <p class="text-muted small mb-0">Percentage discounts for your storefront. Also use gift vouchers for prepaid credit.</p>
      </b-col>
      <b-col cols="auto" class="d-flex gap-2">
        <b-button variant="outline-secondary" size="sm" :to="{ name: 'seller.gift-vouchers' }">Gift vouchers</b-button>
      </b-col>
    </b-row>

    <b-card title="Create offer" class="mb-3">
      <b-alert v-if="formError" variant="danger" show>{{ formError }}</b-alert>
      <b-row>
        <b-col md="4">
          <b-form-group label="Name">
            <b-form-input v-model="form.name" placeholder="Weekend 10% off" />
          </b-form-group>
        </b-col>
        <b-col md="2">
          <b-form-group label="Discount %">
            <b-form-input v-model.number="form.discount_percent" type="number" min="1" max="100" />
          </b-form-group>
        </b-col>
        <b-col md="2">
          <b-form-group label="Min order">
            <b-form-input v-model.number="form.min_order_amount" type="number" min="0" step="1000" />
          </b-form-group>
        </b-col>
        <b-col md="2">
          <b-form-group label="Days">
            <b-form-input v-model.number="form.days_active" type="number" min="1" max="365" />
          </b-form-group>
        </b-col>
        <b-col md="2" class="d-flex align-items-end">
          <b-button variant="primary" class="mb-3 w-100" :disabled="saving" @click="createOffer">
            {{ saving ? 'Saving…' : 'Create' }}
          </b-button>
        </b-col>
      </b-row>
      <b-form-group label="Description (optional)">
        <b-form-textarea v-model="form.description" rows="2" />
      </b-form-group>
    </b-card>

    <b-card title="Your offers">
      <p v-if="error" class="text-danger">{{ error }}</p>
      <b-table v-if="rows.length" :items="rows" :fields="fields" striped responsive small>
        <template #cell(end_datetime)="row">
          <span :title="formatExactDateTime(row.item.end_datetime)">{{ formatHumanDateTime(row.item.end_datetime) }}</span>
        </template>
      </b-table>
      <p v-else-if="loading" class="text-muted mb-0">Loading…</p>
      <EmptyState v-else title="No offers yet" message="Create a percentage offer for your shop." />
    </b-card>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import EmptyState from '@/components/EmptyState.vue'
import { onMounted, reactive, ref } from 'vue'
import { sellerPromotionsApi, type SellerPromotion } from '@/api/sellerPromotions'
import { formatExactDateTime, formatHumanDateTime } from '@/utils/humanFormat'

const loading = ref(false)
const saving = ref(false)
const error = ref('')
const formError = ref('')
const rows = ref<SellerPromotion[]>([])
const form = reactive({
  name: '',
  description: '',
  discount_percent: 10,
  min_order_amount: 0,
  days_active: 30,
})

const fields = [
  { key: 'name', label: 'Name' },
  { key: 'discount_percent', label: '%' },
  { key: 'min_order_amount', label: 'Min' },
  { key: 'is_active', label: 'Active' },
  { key: 'end_datetime', label: 'Ends' },
  { key: 'slug', label: 'Slug' },
]

async function load() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await sellerPromotionsApi.list()
    rows.value = data.results ?? []
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || 'Failed to load'
  } finally {
    loading.value = false
  }
}

async function createOffer() {
  formError.value = ''
  if (!form.name.trim()) {
    formError.value = 'Name is required.'
    return
  }
  saving.value = true
  try {
    await sellerPromotionsApi.create({
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      discount_percent: Number(form.discount_percent),
      min_order_amount: Number(form.min_order_amount) || 0,
      days_active: Number(form.days_active) || 30,
      is_active: true,
    })
    form.name = ''
    form.description = ''
    await load()
  } catch (e: any) {
    formError.value = e?.response?.data?.error || e?.message || 'Create failed'
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  void load()
})
</script>
