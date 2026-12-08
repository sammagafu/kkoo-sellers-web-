import { readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { BootstrapVueNextResolver } from 'unplugin-vue-components/resolvers'

const pkgPath = fileURLToPath(new URL('./package.json', import.meta.url))
const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8')) as { version: string }

function getGitSha(): string {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf-8' }).trim()
  } catch {
    return 'unknown'
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  base: '/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __GIT_SHA__: JSON.stringify(getGitSha()),
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 700,
    cssCodeSplit: true,
    reportCompressedSize: true,
    assetsInlineLimit: 2048,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return
          }

          if (id.includes('/@fullcalendar/')) {
            return 'calendar'
          }

          if (id.includes('/apexcharts/') || id.includes('/chart.js/')) {
            return 'charts'
          }

          if (id.includes('/jsvectormap/')) {
            return 'maps'
          }

          if (id.includes('/dayjs/') || id.includes('/moment/')) {
            return 'date-utils'
          }

          return undefined
        },
      },
    },
    minify: 'esbuild',
  },
  css: {
    preprocessorOptions: {
      scss: {
        quietDeps: true,
      },
    },
  },
  plugins: [
    vue(),
    Components({
      resolvers: [BootstrapVueNextResolver()],
    }),
  ],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // Dev only — production uses Docker nginx (docker/nginx.conf.template) + host nginx
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/media': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
