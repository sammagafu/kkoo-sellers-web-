<template>
  <span class="kkoo-animated-number">{{ formatted }}</span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    value: number | string | null | undefined
    prefix?: string
    suffix?: string
    decimals?: number
    duration?: number
    fallback?: string
  }>(),
  {
    prefix: '',
    suffix: '',
    decimals: undefined,
    duration: 950,
    fallback: '—',
  },
)

interface ParsedValue {
  valid: boolean
  numeric: number
  autoPrefix: string
  autoSuffix: string
  autoDecimals: number
  raw: string
}

const parsed = computed<ParsedValue>(() => {
  if (props.value == null || props.value === '') {
    return { valid: false, numeric: 0, autoPrefix: '', autoSuffix: '', autoDecimals: 0, raw: props.fallback }
  }
  if (typeof props.value === 'number') {
    if (!Number.isFinite(props.value)) {
      return { valid: false, numeric: 0, autoPrefix: '', autoSuffix: '', autoDecimals: 0, raw: props.fallback }
    }
    const autoDecimals = Number.isInteger(props.value) ? 0 : 1
    return { valid: true, numeric: props.value, autoPrefix: '', autoSuffix: '', autoDecimals, raw: String(props.value) }
  }
  const str = String(props.value).trim()
  const match = str.match(/^([^0-9+-]*?)([+-]?\d[\d,]*(?:\.\d+)?)(.*)$/)
  if (!match) {
    return { valid: false, numeric: 0, autoPrefix: '', autoSuffix: '', autoDecimals: 0, raw: str || props.fallback }
  }
  const cleanNum = Number(match[2].replace(/,/g, ''))
  if (!Number.isFinite(cleanNum)) {
    return { valid: false, numeric: 0, autoPrefix: '', autoSuffix: '', autoDecimals: 0, raw: str }
  }
  const decPart = match[2].split('.')[1]
  return {
    valid: true,
    numeric: cleanNum,
    autoPrefix: match[1] ?? '',
    autoSuffix: match[3] ?? '',
    autoDecimals: decPart ? decPart.length : 0,
    raw: str,
  }
})

const current = ref(0)
let rafId = 0

function cancel() {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
}

function animateTo(target: number) {
  cancel()
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  if (reducedMotion || props.duration <= 0) {
    current.value = target
    return
  }

  const from = current.value
  if (from === target) return

  const startTime = performance.now()
  const duration = props.duration

  const step = (now: number) => {
    const progress = Math.min((now - startTime) / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 4)
    current.value = from + (target - from) * eased
    if (progress < 1) {
      rafId = requestAnimationFrame(step)
    } else {
      current.value = target
      rafId = 0
    }
  }

  rafId = requestAnimationFrame(step)
}

watch(
  () => parsed.value,
  (next) => {
    if (!next.valid) {
      cancel()
      current.value = 0
      return
    }
    animateTo(next.numeric)
  },
  { immediate: true },
)

onBeforeUnmount(cancel)

const formatted = computed(() => {
  if (!parsed.value.valid) return parsed.value.raw
  const dec = props.decimals ?? parsed.value.autoDecimals
  const n = dec > 0 ? current.value : Math.round(current.value)
  const numStr = n.toLocaleString('en-US', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  })
  const prefix = props.prefix || parsed.value.autoPrefix
  const suffix = props.suffix || parsed.value.autoSuffix
  return `${prefix}${numStr}${suffix}`
})
</script>

<style scoped>
.kkoo-animated-number {
  font-variant-numeric: tabular-nums;
  display: inline-block;
}
</style>
