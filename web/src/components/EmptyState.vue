<script setup>
defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: '' }
});
</script>

<template>
  <div class="flex flex-col items-center justify-center py-16 text-center">
    <div class="mb-4 grid h-20 w-20 place-items-center rounded-full bg-primary-soft text-3xl text-primary-strong">🌸</div>
    <p class="text-lg font-bold text-text">{{ title }}</p>
    <p v-if="description" class="mt-1 max-w-xs text-sm text-muted">{{ description }}</p>
  </div>
</template>
