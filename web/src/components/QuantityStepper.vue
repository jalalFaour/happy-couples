<script setup>
const props = defineProps({
  modelValue: { type: Number, default: 1 },
  max: { type: Number, default: 999 },
  min: { type: Number, default: 1 }
});
const emit = defineEmits(['update:modelValue', 'maxReached']);

function change(delta) {
  const value = Math.min(Math.max(props.modelValue + delta, props.min), props.max);
  if (value === props.max && value === props.modelValue && delta > 0) {
    emit('maxReached');
    return;
  }
  emit('update:modelValue', value);
}
</script>

<template>
  <div class="flex items-center gap-3">
    <button type="button" class="grid h-11 w-11 place-items-center rounded-full border border-border bg-surface text-lg text-text transition hover:bg-surface-2 press" :disabled="modelValue <= min" @click="change(-1)">−</button>
    <span class="tabular min-w-8 text-center text-lg font-bold">{{ modelValue }}</span>
    <button type="button" class="grid h-11 w-11 place-items-center rounded-full border border-border bg-surface text-lg text-text transition hover:bg-surface-2 press" :disabled="modelValue >= max" @click="change(1)">+</button>
  </div>
</template>
