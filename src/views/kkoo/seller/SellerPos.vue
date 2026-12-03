<template>
  <VerticalLayout>
    <b-row class="mb-3 align-items-center">
      <b-col>
        <h4 class="mb-0">Point of Sale</h4>
        <p class="text-muted mb-0 small">Counter sales — stock checked, mark paid in one step.</p>
      </b-col>
      <b-col cols="auto" class="d-flex gap-2">
        <b-button variant="outline-secondary" size="sm" :to="{ name: 'seller.crm.invoices' }">Invoices</b-button>
        <b-button variant="outline-secondary" size="sm" :to="{ name: 'seller.crm.products' }">Inventory</b-button>
      </b-col>
    </b-row>

    <b-alert v-if="error" variant="danger" show>{{ error }}</b-alert>
    <b-alert v-if="success" variant="success" show>{{ success }}</b-alert>

    <b-row>
      <b-col lg="7" class="mb-3">
        <b-card title="Add items">
          <div class="d-flex flex-wrap gap-2 mb-3">
            <b-form-input
              v-model="barcode"
              placeholder="Scan or type barcode"
              class="flex-grow-1"
              style="min-width: 180px"
              @keyup.enter="lookupBarcode"
            />
            <b-button variant="outline-primary" :disabled="lookingUp" @click="lookupBarcode">
              {{ lookingUp ? '…' : 'Add by barcode' }}
            </b-button>
          </div>
          <b-form-group label="Or pick product">
            <b-form-select v-model="pickedProductId" :options="productOptions" value-field="id" text-field="label" />
          </b-form-group>
          <b-button size="sm" variant="primary" class="mb-3" :disabled="!pickedProductId" @click="addPicked">
            Add to cart
          </b-button>

          <b-table v-if="cart.length" :items="cart" :fields="cartFields" striped small responsive>
            <template #cell(qty)="row">
              <b-form-input v-model.number="row.item.qty" type="number" min="1" step="1" size="sm" style="max-width: 80px" />
            </template>
            <template #cell(unit_price)="row">
              <b-form-input v-model.number="row.item.unit_price" type="number" min="0" step="100" size="sm" style="max-width: 110px" />
            </template>
            <template #cell(line)="row">
              {{ formatMoney(row.item.qty * row.item.unit_price) }}
            </template>
            <template #cell(actions)="row">
              <b-button size="sm" variant="outline-danger" @click="removeLine(row.index)">Remove</b-button>
            </template>
          </b-table>
          <p v-else class="text-muted mb-0">Cart is empty.</p>
        </b-card>
      </b-col>

      <b-col lg="5" class="mb-3">
        <b-card title="Checkout">
          <b-form-group label="Customer (optional)">
            <b-form-select v-model="customerId" :options="customerOptions" value-field="id" text-field="name" />
          </b-form-group>
          <b-form-group label="Payment">
            <b-form-select v-model="paymentMethod" :options="paymentOptions" />
          </b-form-group>
          <b-form-group label="Fulfilment">
            <b-form-select v-model="fulfillment" :options="fulfillmentOptions" />
          </b-form-group>
          <b-form-checkbox v-model="autoMarkPaid" class="mb-3">
            Mark paid now
          </b-form-checkbox>
          <div class="d-flex justify-content-between align-items-center mb-3">
            <strong>Total</strong>
            <strong class="fs-5">{{ formatMoney(cartTotal) }}</strong>
          </div>
          <b-button variant="success" block class="w-100" :disabled="saving || cart.length === 0" @click="checkout">
            {{ saving ? 'Saving…' : 'Complete sale' }}
          </b-button>
        </b-card>
      </b-col>
    </b-row>
  </VerticalLayout>
</template>

<script setup lang="ts">
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { crmApi } from '@/api'
import { useCrmWorkspace } from '@/composables/useCrmWorkspace'

type CartLine = {
  product_id: number
  name: string
  qty: number
  unit_price: number
}

const router = useRouter()
const { activeBusinessId, loadWorkspace } = useCrmWorkspace()

const barcode = ref('')
const lookingUp = ref(false)
const pickedProductId = ref<number | null>(null)
const cart = ref<CartLine[]>([])
const customerId = ref<number | null>(null)
const paymentMethod = ref('cash')
const fulfillment = ref('pickup')
const autoMarkPaid = ref(true)
const saving = ref(false)
const error = ref('')
const success = ref('')

const productOptions = ref<{ id: number | null; label: string; selling_price?: number; name?: string }[]>([
  { id: null, label: '— Select —' },
])
const customerOptions = ref<{ id: number | null; name: string }[]>([{ id: null, name: '— Walk-in —' }])

const paymentOptions = [
  { value: 'cash', text: 'Cash' },
  { value: 'mpesa', text: 'M-Pesa' },
  { value: 'tigo', text: 'Mixx by Yas' },
  { value: 'airtel', text: 'Airtel Money' },
  { value: 'bank', text: 'Bank' },
]
const fulfillmentOptions = [
  { value: 'pickup', text: 'Pickup' },
  { value: 'delivery', text: 'Delivery' },
]

const cartFields = [
  { key: 'name', label: 'Item' },
  { key: 'qty', label: 'Quantity' },
  { key: 'unit_price', label: 'Price' },
  { key: 'line', label: 'Line' },
  { key: 'actions', label: '' },
]

const cartTotal = computed(() =>
  cart.value.reduce((sum, line) => sum + Number(line.qty || 0) * Number(line.unit_price || 0), 0),
)

function formatMoney(n: number) {
  return new Intl.NumberFormat('en-TZ', { style: 'currency', currency: 'TZS', maximumFractionDigits: 0 }).format(n || 0)
}

function addProduct(p: { id: number; name: string; selling_price?: number }) {
  const existing = cart.value.find((l) => l.product_id === p.id)
  if (existing) {
    existing.qty += 1
    return
  }
  cart.value.push({
    product_id: p.id,
    name: p.name,
    qty: 1,
    unit_price: Number(p.selling_price || 0),
  })
}

function removeLine(index: number) {
  cart.value.splice(index, 1)
}

function addPicked() {
  const opt = productOptions.value.find((p) => p.id === pickedProductId.value)
  if (!opt?.id) return
  addProduct({ id: opt.id, name: String(opt.name || opt.label), selling_price: opt.selling_price })
  pickedProductId.value = null
}

async function lookupBarcode() {
  const code = barcode.value.trim()
  if (!code) return
  lookingUp.value = true
  error.value = ''
  try {
    const { data } = await crmApi.getProductByBarcode(code, {
      business_id: activeBusinessId.value ?? undefined,
    })
    const p = data as { id?: number; name?: string; selling_price?: number }
    if (!p?.id) {
      error.value = 'Product not found for that barcode.'
      return
    }
    addProduct({ id: p.id, name: String(p.name || `Product ${p.id}`), selling_price: p.selling_price })
    barcode.value = ''
  } catch (e: unknown) {
    error.value = (e as { response?: { data?: { error?: string } }; message?: string })?.response?.data?.error
      || (e as { message?: string }).message
      || 'Barcode lookup failed'
  } finally {
    lookingUp.value = false
  }
}

async function loadOptions() {
  const bid = activeBusinessId.value ?? undefined
  try {
    const [prodRes, custRes] = await Promise.all([
      crmApi.getProducts({ business_id: bid, page_size: 500 }),
      crmApi.getCustomers({ business_id: bid, page_size: 500 }),
    ])
    const prods = ((prodRes.data as { results?: Record<string, unknown>[] }).results ?? []) as Record<string, unknown>[]
    const custs = ((custRes.data as { results?: Record<string, unknown>[] }).results ?? []) as Record<string, unknown>[]
    productOptions.value = [
      { id: null, label: '— Select —' },
      ...prods.map((p) => ({
        id: Number(p.id),
        name: String(p.name ?? p.id),
        label: `${p.name ?? p.id}${p.stock_quantity != null ? ` · stock ${p.stock_quantity}` : ''}`,
        selling_price: Number(p.selling_price ?? 0),
      })),
    ]
    customerOptions.value = [
      { id: null, name: '— Walk-in —' },
      ...custs.map((c) => ({ id: Number(c.id), name: String(c.name ?? c.id) })),
    ]
  } catch {
    /* ignore */
  }
}

async function checkout() {
  error.value = ''
  success.value = ''
  const items = cart.value
    .filter((l) => l.product_id && l.qty > 0)
    .map((l) => ({
      product_id: l.product_id,
      quantity: Number(l.qty),
      unit_price: Number(l.unit_price),
      discount: 0,
    }))
  if (!items.length) {
    error.value = 'Add at least one item.'
    return
  }
  saving.value = true
  try {
    const { data } = await crmApi.posCheckout({
      business_id: activeBusinessId.value ?? undefined,
      customer_id: customerId.value || undefined,
      payment_method: paymentMethod.value,
      fulfillment_type: fulfillment.value,
      auto_mark_paid: autoMarkPaid.value,
      items,
      notes: 'Point of Sale order',
    })
    const created = data as { id?: number; invoice_number?: string }
    success.value = `Sale #${created.invoice_number || created.id} saved.`
    cart.value = []
    if (created?.id != null) {
      await router.push({ name: 'seller.crm.invoices.detail', params: { id: String(created.id) } })
    }
  } catch (e: unknown) {
    const err = e as { response?: { data?: { error?: string; product_name?: string; available?: number } }; message?: string }
    const d = err.response?.data
    error.value = d?.error
      ? `${d.error}${d.product_name ? ` (${d.product_name}` : ''}${d.available != null ? `, stock ${d.available})` : d.product_name ? ')' : ''}`
      : err.message || 'Checkout failed'
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await loadWorkspace()
  await loadOptions()
})
</script>
