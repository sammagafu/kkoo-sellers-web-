<template>
  <div class="main-nav">
    <LogoBox :variant="useLayout.layout.leftSideBarColor === 'light' ? 'light' : 'dark'" />

    <simplebar class="scrollbar">
      <div class="menu-guide-bar px-3 pt-2 pb-1 d-flex align-items-center justify-content-between gap-2">
        <span class="menu-guide-label">
          <Icon icon="solar:info-circle-broken" class="me-1" />
          {{ menuHelperUi.label }}
        </span>
        <button
          type="button"
          class="menu-guide-toggle"
          :aria-pressed="showMenuHelpers"
          @click="toggleMenuHelpers"
        >
          {{ showMenuHelpers ? menuHelperUi.on : menuHelperUi.off }}
        </button>
      </div>
      <AppMenu :menu-items="menuItems" />
    </simplebar>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, provide, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Icon } from "@iconify/vue";
import simplebar from 'simplebar-vue';
import AppMenu from '@/components/AppMenu/index.vue';
import { getKkooMenuItems } from '@/assets/data/kkoo-menu';
import { getMenuHelperUi } from '@/assets/data/menuHelpers';
import { useLayoutStore } from '@/stores/layout';
import { useAuthStore } from '@/stores/auth';
import { useCrmSession } from '@/composables/useCrmSession';
import { ROLES } from '@/acl';

const useLayout = useLayoutStore();
const auth = useAuthStore();
const { locale } = useI18n();
const menuHelperUi = computed(() => getMenuHelperUi(locale.value));
const showMenuHelpers = ref<boolean>(
  typeof window === 'undefined' ? true : window.localStorage.getItem('kkoo_menu_guide') !== 'off',
);
provide('showMenuHelpers', showMenuHelpers);
const toggleMenuHelpers = () => {
  showMenuHelpers.value = !showMenuHelpers.value;
  try {
    window.localStorage.setItem('kkoo_menu_guide', showMenuHelpers.value ? 'on' : 'off');
  } catch {
    // ignore storage errors
  }
};
const { crmPermissions, loadCrmSession } = useCrmSession();

const menuItems = computed(() =>
  getKkooMenuItems(
    auth.role,
    auth.isSeller ? auth.isSellerVerified : true,
    auth.user,
    auth.activePanelRole,
    auth.activePanelRole === ROLES.CRM_MEMBER ? crmPermissions.value : null,
    auth.activeAccountRole,
  )
);

const DESKTOP_BREAKPOINT = 1140;
const DESKTOP_SIZES = new Set(['sm-hover', 'sm-hover-active', 'default', 'condensed']);
const { layout, setLeftSideBarSize } = useLayout;

let lastDesktopSize: typeof layout.leftSideBarSize = 'sm-hover-active';

const resize = () => {
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    if (DESKTOP_SIZES.has(layout.leftSideBarSize)) {
      lastDesktopSize = layout.leftSideBarSize;
    }
    if (layout.leftSideBarSize !== 'hidden') {
      setLeftSideBarSize('hidden');
    }
    return;
  }
  const restore = layout.leftSideBarSize === 'hidden' ? lastDesktopSize : layout.leftSideBarSize;
  if (layout.leftSideBarSize !== restore) {
    setLeftSideBarSize(restore);
  }
};

onMounted(() => {
  if (DESKTOP_SIZES.has(layout.leftSideBarSize)) {
    lastDesktopSize = layout.leftSideBarSize;
  }
  if (auth.activePanelRole === ROLES.CRM_MEMBER || auth.isSeller) {
    void loadCrmSession();
  }
  resize();
  window.addEventListener('resize', resize);
});

onUnmounted(() => {
  window.removeEventListener('resize', resize);
});
</script>