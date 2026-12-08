<template>
  <div class="kkoo-row-actions d-inline-flex align-items-center justify-content-end gap-1">
    <b-button
      v-if="primary"
      size="sm"
      :variant="primary.variant || 'outline-primary'"
      :to="primary.to"
      :disabled="primary.disabled"
      class="kkoo-row-actions__primary"
      @click="primary.onClick ? primary.onClick() : undefined"
    >
      {{ primary.label }}
    </b-button>

    <b-dropdown
      v-if="visibleMenuItems.length"
      size="sm"
      variant="outline-secondary"
      no-caret
      end
      toggle-class="kkoo-row-actions__more px-2"
      aria-label="More actions"
    >
      <template #button-content>
        <Icon icon="solar:menu-dots-bold" width="16" height="16" />
      </template>

      <template v-for="(item, idx) in visibleMenuItems" :key="item.key || item.label || idx">
        <b-dropdown-divider v-if="item.divider" />
        <b-dropdown-item
          v-else
          :to="item.to"
          :disabled="item.disabled"
          :link-class="item.danger ? 'text-danger' : ''"
          @click="item.onClick ? item.onClick() : undefined"
        >
          <span class="d-inline-flex align-items-center gap-2">
            <Icon v-if="item.icon" :icon="item.icon" width="15" height="15" />
            <span>{{ item.label }}</span>
          </span>
        </b-dropdown-item>
      </template>
    </b-dropdown>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { Icon } from '@iconify/vue'
import type { BadgeTone } from '@/utils/humanFormat'

export interface RowActionItem {
  key?: string
  label?: string
  icon?: string
  variant?: BadgeTone | `outline-${BadgeTone}`
  to?: RouteLocationRaw
  onClick?: () => void
  danger?: boolean
  disabled?: boolean
  hidden?: boolean
  divider?: boolean
}

const props = defineProps<{
  primary?: RowActionItem | null
  items?: RowActionItem[]
}>()

const visibleMenuItems = computed(() => (props.items ?? []).filter((i) => !i.hidden))
</script>

<style scoped>
.kkoo-row-actions__primary {
  white-space: nowrap;
}
.kkoo-row-actions__more {
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
</style>
