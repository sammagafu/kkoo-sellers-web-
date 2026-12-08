<template>
  <div class="kkoo-app-shell" data-kkoo-portal="admin">
    <div class="kkoo-portal-strip" aria-hidden="true" />
    <RouterView />
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router';
import { useLayoutStore } from '@/stores/layout';
import { useAutoPageTranslate } from '@/i18n/pageTranslator';
import { onMounted } from 'vue';

useAutoPageTranslate();

onMounted(() => {
  useLayoutStore().init();
  document.documentElement.setAttribute('data-kkoo-portal', 'admin');
});
</script>
