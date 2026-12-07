<template>
  <component
    :is="item.to ? 'router-link' : 'div'"
    :to="item.to"
    class="dashboard-stat-card-wrapper"
    :class="{ 'dashboard-stat-card-wrapper--link': item.to }"
  >
    <Card class="dashboard-stat-card" :class="`dashboard-stat-card--${colorVariant}`">
      <template #content>
        <div class="stat-card-body">
          <div class="d-flex align-items-start gap-3">
            <div class="stat-card-icon-wrap" :class="`stat-card-icon-bg--${colorVariant}`">
              <Icon :icon="item.icon" class="stat-card-icon" />
            </div>
            <div class="flex-grow-1 min-w-0">
              <p class="stat-card-title mb-1">{{ item.title }}</p>
              <h3 class="stat-card-value m-0">
                <AnimatedNumber
                  :value="numericTarget"
                  :prefix="item.prefix ?? ''"
                  :suffix="item.suffix ?? ''"
                  :decimals="decimals"
                  :duration="1100"
                />
              </h3>
            </div>
          </div>
        </div>
      </template>

      <template v-if="item.to || item.growth" #footer>
        <div class="stat-card-footer d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div v-if="item.growth" class="d-flex align-items-center gap-2">
            <Tag
              :severity="item.growth > 0 ? 'success' : 'danger'"
              :value="`${item.growth > 0 ? '+' : '-'}${Math.abs(item.growth)}%`"
              rounded
            />
            <span class="text-muted stat-card-meta">Last Month</span>
          </div>
          <span v-if="item.to" class="stat-card-link">View details →</span>
        </div>
      </template>
    </Card>
  </component>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { computed } from 'vue'
import Card from 'primevue/card'
import Tag from 'primevue/tag'
import { Icon } from '@iconify/vue'
import type { StatisticCardType } from '@/types'
import AnimatedNumber from '@/components/dashboard/AnimatedNumber.vue'

const props = defineProps({
  item: {
    type: Object as PropType<StatisticCardType>,
    required: true,
  },
  variant: {
    type: String as PropType<'primary' | 'success' | 'danger' | 'warning' | 'info' | 'purple' | 'teal' | 'pink' | 'orange'>,
    default: 'primary',
  },
})

const numericTarget = computed(() => Number(props.item.statistic) || 0)
const decimals = computed(() => (Number.isInteger(numericTarget.value) ? 0 : 2))

const colorVariants = ['purple', 'gold', 'primary', 'green', 'purple', 'gold', 'primary', 'green'] as const
const colorVariant = computed(() => {
  if (props.variant !== 'primary') return props.variant
  const hash = props.item.title.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return colorVariants[hash % colorVariants.length]
})
</script>

<style scoped>
.dashboard-stat-card-wrapper {
  display: block;
  text-decoration: none;
  color: inherit;
  height: 100%;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.dashboard-stat-card-wrapper--link {
  cursor: pointer;
}

.dashboard-stat-card-wrapper--link:hover {
  transform: translateY(-3px);
}

.dashboard-stat-card {
  border: 1px solid var(--kkoo-border-subtle, rgba(31, 20, 46, 0.11));
  border-radius: 1.25rem;
  height: 100%;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(26, 20, 35, 0.04);
  transition: box-shadow 0.25s ease, border-color 0.25s ease;
}

.dashboard-stat-card-wrapper--link:hover :deep(.p-card) {
  box-shadow: 0 10px 26px rgba(26, 20, 35, 0.09);
  border-color: rgba(92, 48, 143, 0.28);
}

.dashboard-stat-card :deep(.p-card-body) {
  padding: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.dashboard-stat-card :deep(.p-card-content) {
  padding: 0;
  flex: 1 1 auto;
}

.dashboard-stat-card :deep(.p-card-footer) {
  padding: 0;
}

.stat-card-body {
  padding: 1.2rem 1.25rem;
}

.stat-card-icon-wrap {
  width: 2.75rem;
  height: 2.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border-radius: 0.85rem;
}

.stat-card-icon-bg--teal { background: rgba(20, 184, 166, 0.14); }
.stat-card-icon-bg--teal .stat-card-icon { color: #0f766e !important; }

.stat-card-icon-bg--purple,
.stat-card-icon-bg--primary { background: rgba(92, 48, 143, 0.12); }
.stat-card-icon-bg--purple .stat-card-icon,
.stat-card-icon-bg--primary .stat-card-icon { color: var(--kkoo-primary-text, #5c308f) !important; }

.stat-card-icon-bg--pink { background: rgba(236, 72, 153, 0.13); }
.stat-card-icon-bg--pink .stat-card-icon { color: #be185d !important; }

.stat-card-icon-bg--orange,
.stat-card-icon-bg--gold,
.stat-card-icon-bg--warning { background: rgba(247, 168, 41, 0.18); }
.stat-card-icon-bg--orange .stat-card-icon,
.stat-card-icon-bg--gold .stat-card-icon,
.stat-card-icon-bg--warning .stat-card-icon { color: var(--kkoo-accent-text, #945200) !important; }

.stat-card-icon-bg--red,
.stat-card-icon-bg--danger { background: rgba(220, 38, 38, 0.12); }
.stat-card-icon-bg--red .stat-card-icon,
.stat-card-icon-bg--danger .stat-card-icon { color: #b91c1c !important; }

.stat-card-icon-bg--green,
.stat-card-icon-bg--success { background: rgba(16, 185, 129, 0.14); }
.stat-card-icon-bg--green .stat-card-icon,
.stat-card-icon-bg--success .stat-card-icon { color: #047857 !important; }

.stat-card-icon-bg--cyan,
.stat-card-icon-bg--blue,
.stat-card-icon-bg--info { background: rgba(14, 116, 144, 0.12); }
.stat-card-icon-bg--cyan .stat-card-icon,
.stat-card-icon-bg--blue .stat-card-icon,
.stat-card-icon-bg--info .stat-card-icon { color: #0e7490 !important; }

.stat-card-icon {
  width: 1.5rem;
  height: 1.5rem;
}

.stat-card-title {
  font-size: 0.875rem;
  line-height: 1.4;
  color: var(--kkoo-text-muted, #4e455c);
  font-weight: 600;
  overflow-wrap: anywhere;
}

.stat-card-value {
  font-family: 'Poppins', sans-serif;
  font-size: clamp(1.25rem, 1.6vw, 1.65rem);
  line-height: 1.24;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--bs-body-color);
  overflow-wrap: anywhere;
}

.stat-card-footer {
  background: var(--kkoo-surface-muted, #f3eef7);
  border-top: 1px solid var(--kkoo-border-subtle, rgba(31, 20, 46, 0.08));
  font-size: 0.8125rem;
  padding: 0.7rem 1.25rem;
}

.stat-card-meta {
  font-size: 0.8125rem;
  font-weight: 500;
}

.stat-card-link {
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--kkoo-primary-text, #5c308f);
}

:global(html[data-bs-theme='dark']) .dashboard-stat-card {
  background: var(--kkoo-dark-surface, #171220);
  border-color: rgba(235, 224, 255, 0.12);
}

:global(html[data-bs-theme='dark']) .stat-card-footer {
  background: rgba(235, 224, 255, 0.04);
  border-top-color: rgba(235, 224, 255, 0.08);
}

:global(html[data-bs-theme='dark']) .stat-card-link {
  color: #f9b84a;
}

:global(html[data-bs-theme='dark']) .stat-card-icon-bg--green .stat-card-icon,
:global(html[data-bs-theme='dark']) .stat-card-icon-bg--success .stat-card-icon {
  color: #34d399 !important;
}

:global(html[data-bs-theme='dark']) .stat-card-icon-bg--danger .stat-card-icon,
:global(html[data-bs-theme='dark']) .stat-card-icon-bg--red .stat-card-icon {
  color: #f87171 !important;
}

:global(html[data-bs-theme='dark']) .stat-card-icon-bg--info .stat-card-icon,
:global(html[data-bs-theme='dark']) .stat-card-icon-bg--blue .stat-card-icon,
:global(html[data-bs-theme='dark']) .stat-card-icon-bg--cyan .stat-card-icon {
  color: #38bdf8 !important;
}
</style>
