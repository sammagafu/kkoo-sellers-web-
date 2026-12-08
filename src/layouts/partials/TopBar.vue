<template>
  <header class="topbar">
    <b-container fluid>
      <div class="navbar-header">
        <div class="d-flex align-items-center gap-2">
          <!-- Menu Toggle Button -->
          <div class="topbar-item">
            <button
              type="button"
              class="button-toggle-menu topbar-button"
              :aria-label="menuToggleLabel"
              :title="menuToggleLabel"
              :aria-expanded="isSidebarExpanded"
              @click="toggleLeftSideBar"
            >
              <Icon icon="solar:hamburger-menu-broken" class="fs-24 align-middle" />
            </button>
          </div>

          <PortalBadge portal="admin" />

          <!-- CRM company (multi-business users) -->
          <CrmCompanySwitcher class="flex-shrink-1" />

          <!-- App Search-->
          <form class="app-search d-none d-md-block me-auto" @submit.prevent="onSearchSubmit">
            <div class="position-relative">
              <input
                v-model="searchQuery"
                type="search"
                class="form-control"
                :placeholder="$t('common.search') + '…'"
                autocomplete="off"
              />
              <Icon icon="solar:magnifer-broken" class="search-widget-icon" />
            </div>
          </form>
        </div>

        <div class="d-flex align-items-center gap-1">
          <!-- Seller: Display microsite link -->
          <a
            v-if="auth.isSeller && hasSellerStoreLink"
            :href="sellerStoreLinkUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="topbar-item topbar-button d-flex align-items-center gap-1 text-nowrap px-2"
            title="Open your public store in a new tab"
          >
            <Icon icon="solar:monitor-bold" class="fs-20 align-middle" />
            <span class="d-none d-lg-inline small">Display microsite</span>
          </a>

          <!-- Profile completion indicator -->
          <router-link
            v-if="profileCompletion.showInTopBar"
            :to="profileRouteTo"
            class="topbar-profile-progress d-flex align-items-center gap-2 text-decoration-none px-2 py-1 rounded"
            title="Complete your profile"
          >
            <span class="topbar-profile-progress-label small text-nowrap">Profile</span>
            <div class="topbar-profile-progress-bar-wrap" style="width: 64px;">
              <b-progress :value="profileCompletion.percentage" :max="100" class="topbar-profile-progress-bar" style="height: 6px;" />
            </div>
            <span class="topbar-profile-progress-pct small fw-semibold">{{ profileCompletion.percentage }}%</span>
          </router-link>

          <!-- Role Switcher (Admin / Staff / Customer Care / Seller / Creator / CRM / Buyer) -->
          <DropDown v-if="roleSwitchItems.length > 1" class="topbar-item">
            <button
              type="button"
              class="topbar-button d-flex align-items-center gap-1 px-2 text-nowrap topbar-role-trigger"
              id="page-header-role-dropdown"
              data-bs-toggle="dropdown"
              aria-haspopup="true"
              aria-expanded="false"
              title="Switch profile role"
            >
              <Icon :icon="activeRoleMeta.icon" class="fs-18 align-middle" />
              <span class="d-none d-sm-inline small fw-semibold">{{ activeRoleMeta.label }}</span>
              <Icon icon="solar:alt-arrow-down-linear" class="fs-14 align-middle opacity-75" />
            </button>
            <div class="dropdown-menu dropdown-menu-end py-2" aria-labelledby="page-header-role-dropdown">
              <span class="dropdown-header small text-muted">Switch workspace</span>
              <button
                v-for="item in roleSwitchItems"
                :key="item.role"
                type="button"
                class="dropdown-item d-flex align-items-center justify-content-between gap-3"
                :class="{ active: auth.activeAccountRole === item.role }"
                @click="onSwitchRole(item.role)"
              >
                <span class="d-flex align-items-center gap-2">
                  <Icon :icon="item.icon" class="fs-18" />
                  <span>{{ item.label }}</span>
                </span>
                <span v-if="auth.activeAccountRole === item.role" class="badge bg-primary-subtle text-primary rounded-pill">
                  Active
                </span>
              </button>
            </div>
          </DropDown>

          <!-- KKOO web apps -->
          <DropDown class="topbar-item">
            <button
              type="button"
              class="topbar-button"
              id="page-header-apps-dropdown"
              data-bs-toggle="dropdown"
              aria-haspopup="true"
              aria-expanded="false"
              title="Switch KKOO app"
            >
              <Icon icon="solar:widget-5-broken" class="fs-24 align-middle" />
            </button>
            <div class="dropdown-menu dropdown-menu-end py-2" aria-labelledby="page-header-apps-dropdown">
              <span class="dropdown-header small text-muted">KKOO apps</span>
              <a
                v-for="item in visibleAppSwitcherItems"
                :key="item.key"
                :href="item.href"
                class="dropdown-item d-flex align-items-center gap-2"
              >
                <Icon :icon="item.icon" class="fs-18 text-muted" />
                <span>{{ item.label }}</span>
              </a>
            </div>
          </DropDown>

          <!-- Notification -->
          <DropDown class="topbar-item">
            <button type="button" class="topbar-button position-relative" id="page-header-notifications-dropdown"
              data-bs-toggle="dropdown" aria-haspopup="true" aria-expanded="false">
              <Icon icon="solar:bell-bing-broken" class="fs-24 align-middle" />
              <span v-if="notificationUnreadCount > 0" class="position-absolute topbar-badge fs-10 translate-middle badge bg-danger rounded-pill">{{ notificationUnreadCount }}<span class="visually-hidden">unread</span></span>
            </button>
            <div class="dropdown-menu py-0 dropdown-lg dropdown-menu-end"
              aria-labelledby="page-header-notifications-dropdown">
              <div class="p-3 border-top-0 border-start-0 border-end-0 border-dashed border">
                <b-row class="align-items-center">
                  <div class="col">
                    <h6 class="m-0 fs-16 fw-semibold">Notifications</h6>
                  </div>
                  <div class="col-auto">
                    <button v-if="notificationUnreadCount > 0" type="button" class="btn btn-link btn-sm p-0 text-decoration-underline" :disabled="notificationMarkingAll" @click="notificationMarkAllRead">
                      Clear all
                    </button>
                  </div>
                </b-row>
              </div>
              <simplebar data-simplebar style="max-height: 280px;">
                <router-link v-for="n in notificationItems" :key="n.id" :to="notificationOrderLink(n)" class="dropdown-item py-3 border-bottom text-wrap text-dark text-decoration-none d-block" @click="notificationMarkRead(n)">
                  <div class="d-flex gap-2">
                    <span class="rounded-circle flex-shrink-0 d-flex align-items-center justify-content-center bg-soft-primary text-primary" style="width: 36px; height: 36px;">
                      <Icon icon="solar:bell-bing-broken" class="fs-18" />
                    </span>
                    <div class="flex-grow-1 min-w-0">
                      <p class="mb-0 fw-semibold text-wrap">{{ n.title || 'Notification' }}</p>
                      <p v-if="n.message" class="mb-0 small text-muted text-wrap">{{ n.message }}</p>
                      <small class="text-muted">{{ notificationFormatDate(n.created_at) }}</small>
                    </div>
                  </div>
                </router-link>
                <div v-if="!notificationLoading && !notificationItems.length" class="text-center py-4 text-muted small">
                  No notifications
                </div>
                <div v-if="notificationLoading" class="text-center py-3">
                  <b-spinner small />
                </div>
              </simplebar>
              <div class="text-center py-3">
                <router-link :to="{ name: 'account.notifications' }" class="btn btn-primary btn-sm">View all</router-link>
              </div>
            </div>
          </DropDown>

          <!-- User -->
          <DropDown class="topbar-item">
            <a type="button" class="topbar-button topbar-user-trigger" id="page-header-user-dropdown" data-bs-toggle="dropdown"
              aria-haspopup="true" aria-expanded="false">
              <span class="d-flex align-items-center gap-2">
                <span class="topbar-user-avatar flex-shrink-0">
                  <img
                    v-if="topbarAvatarUrl"
                    class="rounded-circle object-fit-cover"
                    width="32"
                    height="32"
                    :src="topbarAvatarUrl"
                    alt=""
                  />
                  <span
                    v-else
                    class="topbar-user-avatar-placeholder rounded-circle d-inline-flex align-items-center justify-content-center"
                    aria-hidden="true"
                  >
                    <Icon icon="solar:user-circle-bold-duotone" class="fs-24 text-muted" />
                  </span>
                </span>
                <span v-if="topbarUserShortName" class="d-none d-xl-inline small text-truncate topbar-user-name">
                  {{ topbarUserShortName }}
                </span>
              </span>
            </a>
            <div class="dropdown-menu dropdown-menu-end">
              <div class="dropdown-header d-flex align-items-center gap-2 py-2">
                <span class="topbar-user-avatar flex-shrink-0">
                  <img
                    v-if="topbarAvatarUrl"
                    class="rounded-circle object-fit-cover"
                    width="40"
                    height="40"
                    :src="topbarAvatarUrl"
                    alt=""
                  />
                  <span
                    v-else
                    class="topbar-user-avatar-placeholder topbar-user-avatar-placeholder--lg rounded-circle d-inline-flex align-items-center justify-content-center"
                    aria-hidden="true"
                  >
                    <Icon icon="solar:user-circle-bold-duotone" class="fs-32 text-muted" />
                  </span>
                </span>
                <span class="min-w-0 fw-semibold text-truncate">{{ userWelcomeText }}</span>
              </div>

              <router-link class="dropdown-item" :to="{ name: item.route?.name }"
                v-for="(item, idx) in profileMenuItems" :key="idx">
                <i :class="`bx ${item.icon} text-muted fs-18 align-middle me-1`"></i><span class="align-middle">{{
                  profileItemLabel(item) }}</span>
              </router-link>

              <div class="dropdown-divider my-1"></div>

              <span class="dropdown-header small text-muted">{{ t('chrome.language') }}</span>
              <button
                v-for="loc in supportedLocales"
                :key="loc.code"
                type="button"
                class="dropdown-item small"
                :class="{ active: locale === loc.code }"
                @click="setLocale(loc.code)"
              >
                {{ loc.name }}
              </button>

              <div class="dropdown-divider my-1"></div>

              <button type="button" class="dropdown-item" @click="toggleTheme">
                <Icon
                  :icon="useLayout.layout.theme === 'dark' ? 'solar:sun-2-broken' : 'solar:moon-broken'"
                  class="fs-18 align-middle me-1 text-muted"
                />
                <span class="align-middle">{{ useLayout.layout.theme === 'dark' ? t('chrome.lightMode') : t('chrome.darkMode') }}</span>
              </button>

              <div class="dropdown-divider my-1"></div>

              <button type="button" class="dropdown-item text-danger" @click="onLogout">
                <i class="bx bx-log-out fs-18 align-middle me-1"></i><span class="align-middle">{{ t('chrome.logout') }}</span>
              </button>
            </div>
          </DropDown>
        </div>
      </div>
    </b-container>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { useRouter, useRoute, type RouteLocationRaw } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Icon } from "@iconify/vue";
import simplebar from 'simplebar-vue';

import { useLayoutStore } from '@/stores/layout';
import { BUYER_ACCOUNT_ROLE, useAuthStore, type AccountRole } from '@/stores/auth';
import { useProfileCompletion } from '@/composables/useProfileCompletion';
import { useSellerStoreLink } from '@/composables/useSellerStoreLink';
import { profileMenuItems } from "@/layouts/partials/data";
import { notificationsApi } from '@/api';
import { ROLES } from '@/acl';
import { supportedLocales, setLocale as setLocaleStorage, type LocaleCode } from '@/i18n';
import { bizWebPath } from '@/config/cross-app-links';

const { t, locale } = useI18n();
function setLocale(code: LocaleCode) {
  setLocaleStorage(code);
}
function profileItemLabel(item: { key: string; label: string }) {
  if (item.key === 'profile') return t('chrome.profile')
  if (item.key === 'backup-codes') return t('chrome.backupCodes')
  if (item.key === 'lock-screen') return t('chrome.lockScreen')
  return item.label
}

import {
  bizCrmUrl,
  bizSellerDashboardUrl,
  buyerAccountUrl,
  kkooAppSwitcherItems,
} from '@/config/app-portal-links'
import DropDown from "@/components/DropDown.vue";
import PortalBadge from '@/components/PortalBadge.vue';
import CrmCompanySwitcher from '@/components/crm/CrmCompanySwitcher.vue';
import { resolveAssetUrl } from '@/utils/assetUrl';

const router = useRouter();
const route = useRoute();
const searchQuery = ref('');
const auth = useAuthStore();

const roleMetaMap: Record<string, { label: string; icon: string }> = {
  [ROLES.ADMIN]: { label: 'Admin', icon: 'solar:shield-user-bold' },
  [ROLES.STAFF]: { label: 'Staff', icon: 'solar:users-group-rounded-bold' },
  [ROLES.CS]: { label: 'Customer Care', icon: 'solar:headphones-round-sound-bold' },
  [ROLES.SELLER]: { label: 'Seller', icon: 'solar:shop-2-bold' },
  [ROLES.CONTENT_CREATOR]: { label: 'Creator', icon: 'solar:stars-minimalistic-bold' },
  [ROLES.CRM_MEMBER]: { label: 'Business CRM', icon: 'solar:buildings-3-bold' },
  [BUYER_ACCOUNT_ROLE]: { label: 'Buyer', icon: 'solar:cart-large-2-bold' },
};

const roleSwitchItems = computed(() =>
  auth.availableAccountRoles.map((role) => ({
    role,
    label: roleMetaMap[role]?.label ?? String(role),
    icon: roleMetaMap[role]?.icon ?? 'solar:user-circle-bold',
  })),
);

const activeRoleMeta = computed(() => {
  const r = auth.activeAccountRole ?? ROLES.ADMIN;
  return roleMetaMap[r] ?? { label: 'Admin', icon: 'solar:shield-user-bold' };
});

const visibleAppSwitcherItems = computed(() =>
  kkooAppSwitcherItems.filter((item) => {
    if (item.key === 'admin') return auth.hasRole(ROLES.ADMIN) || auth.hasRole(ROLES.STAFF);
    if (item.key === 'cs' || item.key === 'cs-inbox') return auth.hasRole(ROLES.CS);
    if (item.key === 'seller') return auth.hasRole(ROLES.SELLER);
    if (item.key === 'crm') return auth.hasRole(ROLES.CRM_MEMBER) || auth.hasRole(ROLES.SELLER);
    return true;
  }),
);

async function onSwitchRole(role: AccountRole) {
  auth.setActiveAccountRole(role);
  if (role === ROLES.ADMIN || role === ROLES.STAFF) {
    await router.push({ name: 'dashboards.index' });
    return;
  }
  if (role === ROLES.CS) {
    await router.push({ name: 'admin.cs.workbench' });
    return;
  }
  if (role === ROLES.SELLER) {
    window.location.href = bizSellerDashboardUrl;
    return;
  }
  if (role === ROLES.CONTENT_CREATOR) {
    window.location.href = bizWebPath('/creator');
    return;
  }
  if (role === ROLES.CRM_MEMBER) {
    window.location.href = bizCrmUrl;
    return;
  }
  if (role === BUYER_ACCOUNT_ROLE) {
    window.location.href = buyerAccountUrl;
  }
}

watch(
  () => [route.name, route.query.search] as const,
  ([name, q]) => {
    const routeName = name != null ? String(name) : ''
    if (routeName !== 'admin.catalog.products' && routeName !== 'seller.products') return
    searchQuery.value = q != null ? String(q).trim() : ''
  },
  { immediate: true },
)

function onSearchSubmit() {
  const q = searchQuery.value?.trim();
  if (!q) return;
  if (auth.isAdminOrStaff) {
    router.push({ name: 'admin.catalog.products', query: { search: q } });
  } else {
    router.push({ name: 'seller.products', query: { search: q } });
  }
}

const useLayout = useLayoutStore();

const profileCompletion = useProfileCompletion();
const { storeLink: sellerStoreLinkUrl, hasStoreLink: hasSellerStoreLink } = useSellerStoreLink();
/** Unwrap for router-link :to (template expects RouteLocationRaw, not ComputedRef). */
const profileRouteTo = computed<RouteLocationRaw>(() => (profileCompletion.profileRoute as { value: RouteLocationRaw }).value);

const notificationItems = ref<{ id: number; title?: string; message?: string; created_at?: string; read_at?: string | null; data?: Record<string, unknown> }[]>([]);
const notificationUnreadCount = ref(0);
const notificationLoading = ref(false);
const notificationMarkingAll = ref(false);

function notificationFormatDate(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function notificationOrderLink(n: { data?: Record<string, unknown> }) {
  const rawId = n.data?.order_id;
  const id = typeof rawId === 'string' || typeof rawId === 'number' ? rawId : undefined;
  if (id !== undefined && auth.isSeller) return { name: 'seller.orders.detail', params: { id } };
  if (id !== undefined && (auth.role === ROLES.ADMIN || auth.role === ROLES.STAFF)) return { name: 'admin.orders.detail', params: { id } };
  return { name: 'account.notifications' };
}

function notificationMarkRead(n: { id: number; read_at?: string | null }) {
  if (n.read_at) return;
  notificationsApi.markRead(n.id).then(() => {
    n.read_at = new Date().toISOString();
    notificationUnreadCount.value = Math.max(0, notificationUnreadCount.value - 1);
  }).catch(() => {});
}

function notificationMarkAllRead() {
  notificationMarkingAll.value = true;
  notificationsApi.markAllRead().then(() => {
    notificationItems.value.forEach((n) => { n.read_at = n.read_at || new Date().toISOString(); });
    notificationUnreadCount.value = 0;
  }).catch(() => {}).finally(() => { notificationMarkingAll.value = false; });
}

function loadNotifications() {
  notificationLoading.value = true;
  Promise.all([
    notificationsApi.list({ unread_only: true }).catch(() => ({ data: [] })),
    notificationsApi.getUnreadCount().catch(() => ({ data: { unread_count: 0 } })),
  ]).then(([listRes, countRes]) => {
    const raw = listRes.data;
    const list = Array.isArray(raw) ? raw : (raw as { results?: unknown[] })?.results ?? [];
    notificationItems.value = (list as typeof notificationItems.value) || [];
    notificationUnreadCount.value = (countRes.data?.unread_count ?? 0) as number;
  }).finally(() => { notificationLoading.value = false; });
}

const topbarAvatarUrl = computed(() => {
  const u = auth.user as { avatar_url?: string; avatar?: string } | null;
  return resolveAssetUrl(u?.avatar_url ?? u?.avatar) ?? '';
});

const topbarUserShortName = computed(() => {
  const u = auth.user;
  if (!u) return '';
  const first = (u as { first_name?: string }).first_name;
  const last = (u as { last_name?: string }).last_name;
  const name = [first, last].filter(Boolean).join(' ');
  if (name) return name;
  return (u as { phone_number?: string }).phone_number ?? '';
});

const userWelcomeText = computed(() => {
  const short = topbarUserShortName.value;
  if (short) return `Welcome, ${short}`;
  return 'Account';
});

const toggleTheme = () => {
  const next = useLayout.layout.theme === 'dark' ? 'light' : 'dark';
  useLayout.setTheme(next);
};

const onLogout = () => {
  auth.logout();
};

const isSidebarExpanded = computed(() => {
  const size = useLayout.layout.leftSideBarSize;
  return size === 'sm-hover-active' || size === 'default';
});

const menuToggleLabel = computed(() => {
  const size = useLayout.layout.leftSideBarSize;
  if (size === 'hidden') return 'Open navigation menu';
  return isSidebarExpanded.value ? 'Collapse navigation menu' : 'Expand navigation menu';
});

const closeMobileDrawer = () => {
  document.documentElement.classList.remove('sidebar-enable');
  document.querySelectorAll('.offcanvas-backdrop.kkoo-sidebar-backdrop').forEach((el) => el.remove());
  document.body.style.overflow = '';
  document.body.style.paddingRight = '';
};

const toggleLeftSideBar = () => {
  const size = useLayout.layout.leftSideBarSize;
  if (size === 'default') {
    return useLayout.setLeftSideBarSize('condensed');
  }
  if (size === 'condensed') {
    return useLayout.setLeftSideBarSize('default');
  }
  if (size === 'sm-hover-active') {
    return useLayout.setLeftSideBarSize('sm-hover');
  }
  if (size === 'sm-hover') {
    return useLayout.setLeftSideBarSize('sm-hover-active');
  }
  if (document.documentElement.classList.contains('sidebar-enable')) {
    closeMobileDrawer();
    return;
  }
  document.documentElement.classList.add('sidebar-enable');
  showBackdrop();
};

const showBackdrop = () => {
  document.querySelectorAll('.offcanvas-backdrop.kkoo-sidebar-backdrop').forEach((el) => el.remove());
  const backdrop = document.createElement('div');
  backdrop.classList.add('offcanvas-backdrop', 'fade', 'show', 'kkoo-sidebar-backdrop');
  document.body.appendChild(backdrop);
  document.body.style.overflow = 'hidden';
  if (window.innerWidth > 1040) {
    document.body.style.paddingRight = '15px';
  }
  backdrop.addEventListener('click', () => {
    closeMobileDrawer();
  });
};

watch(
  () => route.fullPath,
  () => {
    if (document.documentElement.classList.contains('sidebar-enable')) {
      closeMobileDrawer();
    }
  },
);

onMounted(() => {
  useLayout.init();
  loadNotifications();
});

onUnmounted(() => {
  closeMobileDrawer();
});
</script>

<style scoped>
.topbar-profile-progress {
  color: var(--bs-topbar-item-color, var(--bs-body-color));
}
.topbar-profile-progress:hover {
  color: var(--bs-primary);
  background-color: rgba(var(--bs-primary-rgb, 92, 48, 143), 0.1);
}
.topbar-profile-progress-bar-wrap :deep(.progress) {
  background-color: rgba(255, 255, 255, 0.2);
}
.topbar-profile-progress-bar-wrap :deep(.progress-bar) {
  background-color: var(--bs-primary);
}
html[data-bs-theme="dark"] .topbar-profile-progress-bar-wrap :deep(.progress) {
  background-color: rgba(255, 255, 255, 0.15);
}
html[data-bs-theme="dark"] .topbar-profile-progress-bar-wrap :deep(.progress-bar) {
  background-color: var(--bs-secondary);
}
.topbar-role-trigger {
  height: 2.15rem;
  border-radius: 999px;
  border: 1px solid var(--bs-border-color, rgba(92, 48, 143, 0.22));
  background: rgba(var(--bs-primary-rgb, 92, 48, 143), 0.08);
  color: var(--bs-topbar-item-color, var(--bs-body-color));
  padding-inline: 0.7rem !important;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}
.topbar-role-trigger:hover {
  background: rgba(var(--bs-primary-rgb, 92, 48, 143), 0.16);
  border-color: rgba(var(--bs-primary-rgb, 92, 48, 143), 0.4);
}
.topbar-user-trigger {
  border-radius: 999px;
  padding-left: 0.35rem;
  padding-right: 0.5rem;
}
.topbar-user-name {
  max-width: 8rem;
  color: var(--bs-topbar-item-color, var(--bs-body-color));
}
.topbar-user-avatar img,
.topbar-user-avatar-placeholder {
  width: 32px;
  height: 32px;
}
.topbar-user-avatar-placeholder {
  background: rgba(var(--bs-primary-rgb, 92, 48, 143), 0.12);
}
.topbar-user-avatar-placeholder--lg {
  width: 40px;
  height: 40px;
}
</style>

