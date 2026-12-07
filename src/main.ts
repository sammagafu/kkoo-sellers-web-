import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { i18n } from './i18n'
import { wow } from './directives/wow'
import { initOfflineDB } from './utils/offlineStorage'

import {createBootstrap} from 'bootstrap-vue-next'
import { installPrimeVue } from './plugins/primevue'

import 'simplebar'
// Plugin CSS loads with the components that need it (FlatPicker, Choices*, ProductDetail Swiper).

import 'bootstrap-vue-next/dist/bootstrap-vue-next.css'
import '@/assets/scss/app.scss'
import '@/assets/scss/icons.scss'

const app = createApp(App)

app.directive('wow', wow)
app.use(createPinia())
app.use(router)
app.use(i18n)
app.use(createBootstrap())
installPrimeVue(app)

app.mount('#app')

const scheduleOfflineBootstrap = () => {
  const idleWindow = window as Window & {
    requestIdleCallback?: (callback: () => void) => number
  }

  if (idleWindow.requestIdleCallback) {
    idleWindow.requestIdleCallback(() => {
      void initOfflineDB()
    })
    return
  }

  window.setTimeout(() => {
    void initOfflineDB()
  }, 1000)
}

scheduleOfflineBootstrap()

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js')
  })
}
