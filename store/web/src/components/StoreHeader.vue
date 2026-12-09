<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useCartStore } from '@/stores/cart.js';
import { strings } from '@/strings.js';
import ThemeToggle from './ThemeToggle.vue';

const cart = useCartStore();
const count = computed(() => cart.count || 0);
</script>

<template>
  <header class="sticky top-0 z-40 h-14 border-b border-border bg-surface/70 backdrop-blur-md">
    <div class="mx-auto flex h-full max-w-[1200px] items-center justify-between px-4">
      <RouterLink to="/" class="text-lg font-bold text-text">{{ strings.storeName }}</RouterLink>
      <div class="flex items-center gap-3">
        <ThemeToggle />
        <RouterLink to="/cart" class="relative grid h-11 w-11 place-items-center rounded-full border border-border bg-surface text-text transition hover:bg-surface-2">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>
          <span v-if="count > 0" class="absolute -top-1 -left-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary-strong px-1 text-[11px] font-bold text-white">{{ count }}</span>
        </RouterLink>
      </div>
    </div>
  </header>
</template>
