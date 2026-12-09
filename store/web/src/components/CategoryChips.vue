<script setup>
import { strings } from '@/strings.js';

defineProps({
  categories: { type: Array, default: () => [] },
  modelValue: { type: String, default: '' }
});
const emit = defineEmits(['select']);
</script>

<template>
  <div class="sticky top-14 z-30 -mx-4 overflow-x-auto border-b border-border bg-bg/80 px-4 py-2 backdrop-blur-md">
    <div class="no-scrollbar flex gap-2">
      <button class="shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium" :class="!modelValue ? 'border-primary bg-primary-soft text-primary-strong' : 'border-border bg-surface text-muted'" @click="emit('select', '')">{{ strings.all }}</button>
      <button v-for="c in categories" :key="c._id" class="shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium" :class="modelValue === c.slug ? 'border-primary bg-primary-soft text-primary-strong' : 'border-border bg-surface text-muted'" @click="emit('select', c.slug)">{{ c.name }}</button>
    </div>
  </div>
</template>
