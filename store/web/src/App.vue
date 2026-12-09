<script setup>
import { onMounted } from 'vue';
import { RouterView } from 'vue-router';
import AppToast from '@/components/AppToast.vue';
import { useAnalytics } from '@/composables/useAnalytics.js';

const analytics = useAnalytics();
onMounted(() => analytics.trackVisit());
</script>

<template>
  <div>
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
    <AppToast />
  </div>
</template>

<style scoped>
.page-enter-active,
.page-leave-active {
  transition: opacity 0.2s ease;
}
.page-enter-from,
.page-leave-to {
  opacity: 0;
}
</style>
