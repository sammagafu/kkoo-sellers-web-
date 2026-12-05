<template>
  <div :class="customClass ?? 'logo-box'">
    <router-link to="/" class="logo-box-link">
      <img
        :src="logoSrc"
        :height="logoHeight"
        :style="logoHeight ? { height: `${logoHeight}px` } : undefined"
        :class="logoClass ?? undefined"
        alt="KKOO"
      />
    </router-link>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLayoutStore } from '@/stores/layout'
/** Same assets as the index.html splash screen. */
import logoLight from '@/assets/images/logo-light.svg'
import logoDark from '@/assets/images/logo-dark.svg'

type PropsType = {
  customClass?: string
  logoClass?: string
  logoHeight?: number
  /** Surface tone the logo sits on: 'light' (Purple+Gold), 'dark' (Gold+Off-white), or 'auto' (follows theme). */
  variant?: 'auto' | 'light' | 'dark'
}

const props = withDefaults(defineProps<PropsType>(), {
  logoHeight: 40,
  variant: 'auto',
})

const layout = useLayoutStore()
const resolvedVariant = computed<'light' | 'dark'>(() => {
  if (props.variant === 'light' || props.variant === 'dark') return props.variant
  return layout.layout.theme === 'dark' ? 'dark' : 'light'
})
const logoSrc = computed(() => (resolvedVariant.value === 'dark' ? logoDark : logoLight))
</script>
