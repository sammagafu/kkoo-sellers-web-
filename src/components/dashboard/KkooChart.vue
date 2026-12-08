<template>
  <div class="kkoo-chart-wrap">
    <canvas ref="canvasRef" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Chart, { type ChartConfiguration, type ChartData, type ChartOptions, type ChartType } from 'chart.js/auto'

const props = defineProps<{
  type: ChartType
  data: ChartData
  options?: ChartOptions
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
let chartInstance: Chart | null = null

function toPlain<T>(val: T): T {
  if (val === null || val === undefined || typeof val !== 'object') return val
  if (Array.isArray(val)) return val.map((item) => toPlain(item)) as unknown as T
  if (val instanceof Date) return new Date(val.getTime()) as unknown as T
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    out[k] = typeof v === 'function' ? v : toPlain(v)
  }
  return out as T
}

function renderChart() {
  const canvas = canvasRef.value
  if (!canvas) return
  if (chartInstance) {
    chartInstance.destroy()
    chartInstance = null
  }
  const config: ChartConfiguration = {
    type: props.type,
    data: toPlain(props.data),
    options: {
      responsive: true,
      maintainAspectRatio: false,
      ...(props.options ? toPlain(props.options) : {}),
    },
  }
  chartInstance = new Chart(canvas, config)
}

onMounted(() => {
  renderChart()
})

watch(
  () => [props.type, props.data, props.options],
  () => {
    renderChart()
  },
  { deep: true },
)

onBeforeUnmount(() => {
  if (chartInstance) {
    chartInstance.destroy()
    chartInstance = null
  }
})
</script>

<style scoped>
.kkoo-chart-wrap {
  position: relative;
  width: 100%;
  min-height: 180px;
}

.kkoo-chart-wrap canvas {
  display: block;
  width: 100% !important;
  height: 100% !important;
}
</style>
