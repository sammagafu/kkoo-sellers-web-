import type { App } from 'vue'
import PrimeVue from 'primevue/config'
import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

export const KkooPrimePreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#f5effb',
      100: '#e8dbf6',
      200: '#d4b4f7',
      300: '#b794f0',
      400: '#7b46b3',
      500: '#5c308f',
      600: '#4c2578',
      700: '#3b1a5a',
      800: '#2a163f',
      900: '#1a1224',
      950: '#0e0a14',
    },
    colorScheme: {
      light: {
        primary: {
          color: '#5c308f',
          contrastColor: '#ffffff',
          hoverColor: '#3b1a5a',
          activeColor: '#2a163f',
        },
        surface: {
          0: '#ffffff',
          50: '#f7f3ee',
          100: '#f3eef7',
          200: '#e7e0ec',
          300: '#d5cadf',
          400: '#9e92ad',
          500: '#6b617a',
          600: '#4e455c',
          700: '#362e42',
          800: '#241d2e',
          900: '#1a1423',
          950: '#0e0a14',
        },
      },
      dark: {
        primary: {
          color: '#d4b4f7',
          contrastColor: '#1a1423',
          hoverColor: '#e5d1fb',
          activeColor: '#b794f0',
        },
        surface: {
          0: '#f5f2fa',
          50: '#ede9f5',
          100: '#d8cfe6',
          200: '#c2b8d1',
          300: '#968ba8',
          400: '#6e6380',
          500: '#493f59',
          600: '#322a44',
          700: '#292238',
          800: '#201a2c',
          900: '#171220',
          950: '#0e0a14',
        },
      },
    },
  },
})

export function installPrimeVue(app: App) {
  app.use(PrimeVue, {
    theme: {
      preset: KkooPrimePreset,
      options: {
        darkModeSelector: "html[data-bs-theme='dark']",
      },
    },
  })
}
