<template>
  <div class="local-map-picker">
    <div class="d-flex flex-wrap gap-2 mb-2">
      <b-form-input
        :model-value="address"
        :placeholder="placeholder"
        class="flex-grow-1"
        @update:model-value="onAddressInput"
        @blur="emit('blur')"
      />
      <b-button
        type="button"
        size="sm"
        variant="outline-primary"
        :disabled="locating"
        @click="useMyLocation"
      >
        {{ locating ? 'Locating…' : 'Use GPS' }}
      </b-button>
    </div>

    <div v-if="suggestions.length" class="local-map-picker__suggestions border rounded mb-2">
      <button
        v-for="(place, idx) in suggestions"
        :key="idx"
        type="button"
        class="local-map-picker__suggestion-item"
        @mousedown.prevent="selectPlace(place)"
      >
        <span class="fw-semibold d-block">{{ place.name || place.display_name }}</span>
        <small class="text-muted d-block">{{ place.formatted_address || place.display_name }}</small>
      </button>
    </div>

    <div class="local-map-picker__map-wrap border rounded overflow-hidden position-relative">
      <div
        ref="viewportRef"
        class="local-map-picker__canvas"
        role="application"
        aria-label="Interactive KkooApp local map — click to pin your exact pickup entrance"
        @click="onMapClick"
      >
        <img
          v-for="t in visibleTiles"
          :key="t.key"
          :src="t.url"
          alt=""
          class="local-map-picker__tile"
          :style="{ left: `${t.left}px`, top: `${t.top}px` }"
          draggable="false"
        />
        <div
          v-if="hasCoords"
          class="local-map-picker__pin"
          :style="{ left: `${pinPx.x}px`, top: `${pinPx.y}px` }"
        >
          <span class="local-map-picker__pin-dot"></span>
          <span class="local-map-picker__pin-tail"></span>
        </div>
      </div>

      <div class="local-map-picker__zoom">
        <button type="button" class="btn btn-light btn-sm border" aria-label="Zoom in" @click.stop="changeZoom(1)">+</button>
        <button type="button" class="btn btn-light btn-sm border" aria-label="Zoom out" @click.stop="changeZoom(-1)">−</button>
      </div>
    </div>

    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2">
      <small v-if="hasCoords" class="text-success fw-medium">
        ✓ Pinned on KkooApp local maps ({{ Number(latitude).toFixed(5) }}, {{ Number(longitude).toFixed(5) }}) — riders can navigate and route directly here.
      </small>
      <small v-else class="text-muted">
        Type your street/landmark or click anywhere on the map to add your pickup location to KkooApp local maps for rider navigation and routing.
      </small>
    </div>
    <small v-if="geoError" class="text-danger d-block mt-1">{{ geoError }}</small>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import api from '@/api/client'

const props = withDefaults(
  defineProps<{
    address: string
    latitude?: number | null
    longitude?: number | null
    placeholder?: string
  }>(),
  {
    latitude: null,
    longitude: null,
    placeholder: 'Search or enter street, landmark, or area (e.g. Kariakoo, Kinondoni)',
  },
)

const emit = defineEmits<{
  (e: 'update:address', v: string): void
  (e: 'update:latitude', v: number | null): void
  (e: 'update:longitude', v: number | null): void
  (e: 'change'): void
  (e: 'blur'): void
}>()

const DAR_LAT = -6.8161
const DAR_LNG = 39.2804
const TILE_SIZE = 256

const zoom = ref(15)
const centerLat = ref(props.latitude && props.longitude ? props.latitude : DAR_LAT)
const centerLng = ref(props.latitude && props.longitude ? props.longitude : DAR_LNG)
const viewportRef = ref<HTMLElement | null>(null)
const viewportW = ref(520)
const viewportH = ref(210)
const suggestions = ref<Array<Record<string, any>>>([])
const locating = ref(false)
const geoError = ref('')
let searchTimer: ReturnType<typeof setTimeout> | null = null

const hasCoords = computed(
  () =>
    typeof props.latitude === 'number' &&
    typeof props.longitude === 'number' &&
    Number.isFinite(props.latitude) &&
    Number.isFinite(props.longitude) &&
    (props.latitude !== 0 || props.longitude !== 0),
)

watch(
  () => [props.latitude, props.longitude] as const,
  ([lat, lng]) => {
    if (typeof lat === 'number' && typeof lng === 'number' && (lat !== 0 || lng !== 0)) {
      centerLat.value = lat
      centerLng.value = lng
    }
  },
)

function latLngToWorldPx(lat: number, lng: number, z: number) {
  const scale = TILE_SIZE * Math.pow(2, z)
  const x = ((lng + 180) / 360) * scale
  const sinLat = Math.sin((lat * Math.PI) / 180)
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale
  return { x, y }
}

function worldPxToLatLng(x: number, y: number, z: number) {
  const scale = TILE_SIZE * Math.pow(2, z)
  const lng = (x / scale) * 360 - 180
  const n = Math.PI - (2 * Math.PI * y) / scale
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))
  return { lat, lng }
}

const centerWorld = computed(() => latLngToWorldPx(centerLat.value, centerLng.value, zoom.value))

const pinPx = computed(() => {
  if (!hasCoords.value) return { x: viewportW.value / 2, y: viewportH.value / 2 }
  const w = latLngToWorldPx(props.latitude!, props.longitude!, zoom.value)
  return {
    x: viewportW.value / 2 + (w.x - centerWorld.value.x),
    y: viewportH.value / 2 + (w.y - centerWorld.value.y),
  }
})

const visibleTiles = computed(() => {
  const z = zoom.value
  const maxTile = Math.pow(2, z)
  const topLeftX = centerWorld.value.x - viewportW.value / 2
  const topLeftY = centerWorld.value.y - viewportH.value / 2
  const startCol = Math.floor(topLeftX / TILE_SIZE)
  const endCol = Math.floor((topLeftX + viewportW.value) / TILE_SIZE)
  const startRow = Math.floor(topLeftY / TILE_SIZE)
  const endRow = Math.floor((topLeftY + viewportH.value) / TILE_SIZE)
  const out: Array<{ key: string; url: string; left: number; top: number }> = []
  for (let col = startCol; col <= endCol; col++) {
    for (let row = startRow; row <= endRow; row++) {
      if (row < 0 || row >= maxTile) continue
      const wrappedCol = ((col % maxTile) + maxTile) % maxTile
      out.push({
        key: `${z}-${wrappedCol}-${row}`,
        url: `https://tile.openstreetmap.org/${z}/${wrappedCol}/${row}.png`,
        left: col * TILE_SIZE - topLeftX,
        top: row * TILE_SIZE - topLeftY,
      })
    }
  }
  return out
})

function updateViewportSize() {
  if (!viewportRef.value) return
  viewportW.value = viewportRef.value.clientWidth || 520
  viewportH.value = viewportRef.value.clientHeight || 210
}

function changeZoom(delta: number) {
  zoom.value = Math.max(11, Math.min(18, zoom.value + delta))
}

async function reverseFill(lat: number, lng: number) {
  try {
    const { data } = await api.get('/logistics/places/reverse/', { params: { lat, lng } })
    const addr = String(data?.address ?? '').trim()
    if (addr) {
      emit('update:address', addr)
    }
  } catch {
    // keep manual address if reverse lookup is unavailable
  }
}

async function onMapClick(ev: MouseEvent) {
  if (!viewportRef.value) return
  const rect = viewportRef.value.getBoundingClientRect()
  const clickX = ev.clientX - rect.left
  const clickY = ev.clientY - rect.top
  const worldX = centerWorld.value.x - viewportW.value / 2 + clickX
  const worldY = centerWorld.value.y - viewportH.value / 2 + clickY
  const { lat, lng } = worldPxToLatLng(worldX, worldY, zoom.value)
  const rLat = Math.round(lat * 1e6) / 1e6
  const rLng = Math.round(lng * 1e6) / 1e6
  centerLat.value = rLat
  centerLng.value = rLng
  emit('update:latitude', rLat)
  emit('update:longitude', rLng)
  if (!props.address.trim()) {
    await reverseFill(rLat, rLng)
  }
  emit('change')
}

function onAddressInput(val: string | number | null) {
  const text = String(val ?? '')
  emit('update:address', text)
  if (searchTimer) clearTimeout(searchTimer)
  if (text.trim().length < 3) {
    suggestions.value = []
    return
  }
  searchTimer = setTimeout(async () => {
    try {
      const { data } = await api.get('/logistics/places/search/', {
        params: { q: text.trim(), lat: centerLat.value, lng: centerLng.value, limit: 5 },
      })
      const list = Array.isArray(data) ? data : (data?.results ?? data?.places ?? [])
      suggestions.value = Array.isArray(list) ? list : []
    } catch {
      suggestions.value = []
    }
  }, 320)
}

function selectPlace(place: Record<string, any>) {
  const lat = Number(place.latitude ?? place.lat ?? 0)
  const lng = Number(place.longitude ?? place.lng ?? place.lon ?? 0)
  const label = String(place.formatted_address || place.display_name || place.name || '').trim()
  if (label) emit('update:address', label)
  if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
    centerLat.value = lat
    centerLng.value = lng
    zoom.value = 16
    emit('update:latitude', Math.round(lat * 1e6) / 1e6)
    emit('update:longitude', Math.round(lng * 1e6) / 1e6)
  }
  suggestions.value = []
  emit('change')
}

function useMyLocation() {
  geoError.value = ''
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    geoError.value = 'Location access is not supported in this browser. Click on the map to place your pin.'
    return
  }
  locating.value = true
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const rLat = Math.round(pos.coords.latitude * 1e6) / 1e6
      const rLng = Math.round(pos.coords.longitude * 1e6) / 1e6
      centerLat.value = rLat
      centerLng.value = rLng
      zoom.value = 16
      emit('update:latitude', rLat)
      emit('update:longitude', rLng)
      await reverseFill(rLat, rLng)
      emit('change')
      locating.value = false
    },
    () => {
      locating.value = false
      geoError.value = 'Could not read GPS location. Allow location permission or click on the map to pin your shop.'
    },
    { enableHighAccuracy: true, timeout: 10000 },
  )
}

onMounted(() => {
  updateViewportSize()
  window.addEventListener('resize', updateViewportSize)
})

onUnmounted(() => {
  window.removeEventListener('resize', updateViewportSize)
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<style scoped>
.local-map-picker__suggestions {
  background: var(--bs-body-bg);
  max-height: 180px;
  overflow-y: auto;
}
.local-map-picker__suggestion-item {
  display: block;
  width: 100%;
  text-align: left;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--bs-border-color);
  padding: 0.5rem 0.75rem;
  font-size: 0.85rem;
  cursor: pointer;
}
.local-map-picker__suggestion-item:last-child {
  border-bottom: 0;
}
.local-map-picker__suggestion-item:hover {
  background: var(--bs-tertiary-bg);
}
.local-map-picker__canvas {
  position: relative;
  width: 100%;
  height: 210px;
  background: #e9eef3;
  cursor: crosshair;
  overflow: hidden;
  user-select: none;
}
.local-map-picker__tile {
  position: absolute;
  width: 256px;
  height: 256px;
  pointer-events: none;
}
.local-map-picker__pin {
  position: absolute;
  transform: translate(-50%, -100%);
  pointer-events: none;
  z-index: 3;
}
.local-map-picker__pin-dot {
  display: block;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #5c308f;
  border: 3px solid #fff;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
}
.local-map-picker__pin-tail {
  display: block;
  width: 0;
  height: 0;
  margin: -2px auto 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-top: 9px solid #5c308f;
}
.local-map-picker__zoom {
  position: absolute;
  right: 8px;
  top: 8px;
  z-index: 4;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
</style>
