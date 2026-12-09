<script setup>
defineProps({
  sizes: { type: Array, default: () => [] },
  modelValue: { type: String, default: null }
});
const emit = defineEmits(['update:modelValue']);
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <button
      v-for="s in sizes"
      :key="s.size"
      type="button"
      class="min-h-11 min-w-11 rounded-full border px-4 py-2 text-sm font-medium transition press"
      :class="s.stock === 0 ? 'cursor-not-allowed border-border bg-surface/50 text-muted line-through' : s.size === modelValue ? 'border-primary-strong bg-primary-strong text-white' : 'border-border bg-surface text-text hover:bg-surface-2'"
      :disabled="s.stock === 0"
      @click="emit('update:modelValue', s.size)"
    >
      {{ s.size }}
    </button>
  </div>
</template>
