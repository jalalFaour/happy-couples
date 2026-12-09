<script setup>
import { useUiStore } from '@/stores/ui.js';

const ui = useUiStore();
</script>

<template>
  <Teleport to="body">
    <div class="fixed bottom-20 left-1/2 z-[100] -translate-x-1/2 space-y-2 px-4 sm:bottom-6" dir="rtl">
      <TransitionGroup name="toast">
        <div v-for="t in ui.toasts" :key="t.id" class="flex min-w-[240px] max-w-sm items-center gap-3 rounded-full bg-surface px-5 py-3 shadow-hover border border-border animate-slide-in">
          <span class="text-sm font-medium">{{ t.message }}</span>
          <button v-if="t.action" class="shrink-0 text-sm font-bold text-primary-strong" @click="t.action.onClick ? t.action.onClick() : $router.push(t.action.to)">
            {{ t.action.label }}
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(16px);
}
</style>
