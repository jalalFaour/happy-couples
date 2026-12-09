<script setup>
import { computed } from 'vue';

const props = defineProps({
  variants: { type: Array, default: () => [] },
  modelValue: { type: String, default: null }
});
const emit = defineEmits(['update:modelValue']);

const selectedName = computed(() => {
  const v = props.variants.find((v) => String(v._id) === String(props.modelValue));
  return v?.colorName || '';
});

function soldOut(v) {
  return (v.sizes || []).every((s) => s.stock === 0);
}

function select(v) {
  if (soldOut(v)) return;
  emit('update:modelValue', v._id);
}
</script>

<template>
  <div>
    <div class="mb-2 flex items-center gap-2 text-sm">
      <span class="text-muted">اللون:</span>
      <span class="font-bold text-text">{{ selectedName }}</span>
    </div>
    <div class="flex flex-wrap gap-3">
      <button
        v-for="v in variants"
        :key="v._id"
        type="button"
        class="relative h-10 w-10 rounded-full border-2 transition"
        :class="String(v._id) === String(modelValue) ? 'border-primary-strong ring-2 ring-primary ring-offset-2 ring-offset-surface' : 'border-border'"
        :style="{ backgroundColor: v.colorHex }"
        :aria-label="v.colorName"
        @click="select(v)"
      >
        <span v-if="soldOut(v)" class="absolute inset-0 rounded-full" aria-hidden="true">
          <svg viewBox="0 0 100 100" class="h-full w-full text-danger">
            <line x1="10" y1="10" x2="90" y2="90" stroke="currentColor" stroke-width="10" />
          </svg>
        </span>
      </button>
    </div>
  </div>
</template>
