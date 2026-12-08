<template>
  <template v-if="item.disabled">
    <span :class="[linkClassName, 'nav-link-disabled']" :title="menuTooltip">
      <span v-if="item.icon" class="nav-icon">
        <Icon :icon="item.icon" />
      </span>
      <span class="nav-text">
        <span class="nav-label">{{ menuLabel }}</span>
        <small v-if="showHelpers && menuHelper" class="nav-desc">{{ menuHelper }}</small>
      </span>
      <b-badge v-if="item.badge" :variant="null" class="text-end" :class="`bg-${item.badge.variant}`">
        {{ item.badge.text }}
      </b-badge>
    </span>
  </template>
  <router-link
    v-else-if="item.route?.name"
    :class="[currentRouteName === item.route?.name ? 'active' : '', linkClassName]"
    :to="{ name: item.route.name, params: item.route?.params }"
    :title="menuTooltip"
  >
    <span v-if="item.icon" class="nav-icon">
      <Icon :icon="item.icon" />
    </span>
    <span class="nav-text">
      <span class="nav-label">{{ menuLabel }}</span>
      <small v-if="showHelpers && menuHelper" class="nav-desc">{{ menuHelper }}</small>
    </span>
    <b-badge v-if="item.badge" :variant="null" class="text-end" :class="`bg-${item.badge.variant}`">
      {{ item.badge.text }}
    </b-badge>
  </router-link>
  <a v-else-if="item.url" :href="item.url" :class="linkClassName" :target="item.target || '_self'" :title="menuTooltip">
    <span v-if="item.icon" class="nav-icon">
      <Icon :icon="item.icon" />
    </span>
    <span class="nav-text">
      <span class="nav-label">{{ menuLabel }}</span>
      <small v-if="showHelpers && menuHelper" class="nav-desc">{{ menuHelper }}</small>
    </span>
    <b-badge v-if="item.badge" :variant="null" class="text-end" :class="`bg-${item.badge.variant}`">
      {{ item.badge.text }}
    </b-badge>
  </a>
</template>

<script setup lang="ts">
import type { SubMenus } from '@/types/menu'
import { Icon } from '@iconify/vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { computed, inject, ref, type Ref } from 'vue'
import { getMenuHelper } from '@/assets/data/menuHelpers'

const props = defineProps<SubMenus>()
const route = useRoute()
const { t, locale } = useI18n()
const showHelpers = inject<Ref<boolean>>('showMenuHelpers', ref(true))
const currentRouteName = computed(() => route.name)
const linkClassName = computed(() => props.linkClassName ?? props.className ?? '')
const menuLabel = computed(() => {
  const key = 'menu.' + props.item.key
  const translated = t(key)
  return translated && translated !== key ? translated : props.item.label
})
const menuHelper = computed(() =>
  getMenuHelper(props.item.key, (props.item as { description?: string }).description, locale.value),
)
const menuTooltip = computed(() => (menuHelper.value ? `${menuLabel.value} — ${menuHelper.value}` : menuLabel.value))
</script>

<style scoped>
.nav-link-disabled {
  cursor: not-allowed;
  pointer-events: none;
  opacity: 0.65;
}
</style>
