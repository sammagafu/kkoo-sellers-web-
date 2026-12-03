<template>
  <footer class="footer footer--clean">
    <div class="container-fluid">
      <div class="footer__inner">
        <div class="footer__brand-block">
          <p class="footer__copyright mb-0">
            <span>{{ new Date().getFullYear() }} © KkooApp Admin</span>
            <span class="footer__version" :title="`Build ${buildLabel}`">v{{ displayVersion }}</span>
          </p>
          <p class="footer__meta mb-0">
            <span
              class="footer__api"
              :class="{
                'footer__api--ok': apiStatus === 'ok',
                'footer__api--error': apiStatus === 'error',
              }"
              :title="apiStatus === 'ok' ? 'Backend reachable' : apiStatus === 'error' ? 'Backend unreachable' : 'Checking…'"
            >
              <span class="footer__api-dot" aria-hidden="true" />
              {{ apiStatus === 'ok' ? 'API connected' : apiStatus === 'error' ? 'API unavailable' : 'Checking API…' }}
            </span>
          </p>
        </div>

        <div class="footer__links-block">
          <nav class="footer__app-links" aria-label="KkooApp apps">
            <a
              v-for="item in kkooWebFooterLinks"
              :key="item.key"
              :href="item.href"
              class="footer-app-link"
            >{{ item.label }}</a>
            <a
              v-if="appLinks.marketplace.appStore"
              :href="appLinks.marketplace.appStore"
              target="_blank"
              rel="noopener noreferrer"
              class="footer-app-link"
            >App Store</a>
            <span v-else class="footer-app-link text-muted">iOS · Coming soon</span>
            <a
              :href="appLinks.marketplace.googlePlay"
              target="_blank"
              rel="noopener noreferrer"
              class="footer-app-link"
            >Google Play</a>
          </nav>
          <p class="footer__credit mb-0">
            Built by
            <a href="https://neotelabs.com" target="_blank" rel="noopener noreferrer" class="footer-agency">Neotelabs</a>
          </p>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { healthApi } from '@/api'
import { appLinks } from '@/config/app-links'
import { kkooWebFooterLinks } from '@/config/app-portal-links'
import { buildLabel, displayVersion } from '@/config/buildInfo'

const apiStatus = ref<'idle' | 'ok' | 'error'>('idle')

onMounted(async () => {
  try {
    const { data } = await healthApi.getHealth()
    apiStatus.value = data?.status === 'ok' ? 'ok' : 'error'
  } catch {
    apiStatus.value = 'error'
  }
})
</script>

<style scoped>
.footer--clean {
  position: relative;
  background: var(--bs-body-bg);
}

.footer__inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  padding: 0.75rem 0;
}

.footer__copyright {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.6rem;
  font-size: 0.8125rem;
  color: var(--bs-body-color);
  font-weight: 500;
}

.footer__version {
  display: inline-flex;
  align-items: center;
  padding: 0.1rem 0.4rem;
  border-radius: 0.25rem;
  font-size: 0.68rem;
  font-weight: 600;
  font-family: var(--bs-font-monospace);
  color: var(--bs-secondary-color);
  background: rgba(var(--bs-body-color-rgb), 0.05);
  border: 1px solid rgba(var(--bs-body-color-rgb), 0.08);
}

.footer__meta {
  margin-top: 0.2rem;
  font-size: 0.75rem;
  color: var(--bs-secondary-color);
}

.footer__api {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.footer__api-dot {
  width: 0.4rem;
  height: 0.4rem;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.45;
}

.footer__api--ok {
  color: var(--bs-success);
}

.footer__api--ok .footer__api-dot {
  opacity: 1;
}

.footer__api--error {
  color: var(--bs-danger);
}

.footer__api--error .footer__api-dot {
  opacity: 1;
}

.footer__links-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.4rem;
}

.footer__app-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.footer__credit {
  font-size: 0.75rem;
  color: var(--bs-secondary-color);
}

.footer-agency {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.footer-agency:hover {
  color: var(--bs-primary);
}

@media (min-width: 768px) {
  .footer__links-block {
    align-items: flex-end;
    text-align: right;
  }
}

@media (max-width: 575px) {
  .footer__inner {
    flex-direction: column;
    align-items: stretch;
  }

  .footer__links-block {
    padding-top: 0.5rem;
    border-top: 1px solid rgba(var(--bs-body-color-rgb), 0.08);
  }
}
</style>
