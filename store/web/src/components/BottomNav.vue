<script setup>
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { useCartStore } from '@/stores/cart.js';
import { strings } from '@/strings.js';

const route = useRoute();
const cart = useCartStore();
const count = computed(() => cart.count || 0);

const items = [
  { to: '/', label: strings.home, key: 'home' },
  { to: '/', label: strings.categories, key: 'categories' },
  { to: '/cart', label: strings.cart, key: 'cart' }
];

function isActive(key) {
  if (key === 'home') return route.path === '/' && !route.query.category;
  if (key === 'categories') return route.path === '/' && route.query.category;
  if (key === 'cart') return route.path.startsWith('/cart');
  return false;
}
</script>

<template>
  <nav class="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
    <div class="grid grid-cols-3">
      <RouterLink v-for="item in items" :key="item.key" :to="item.to" class="relative flex flex-col items-center gap-0.5 py-2 text-[12px] font-medium" :class="isActive(item.key) ? 'text-primary-strong' : 'text-muted'">
        <svg v-if="item.key === 'home'" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
        <svg v-else-if="item.key === 'categories'" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>
        <span v-else class="relative">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
          <span v-if="count > 0" class="absolute -top-2 -left-3 grid h-4 min-w-4 place-items-center rounded-full bg-primary-strong px-0.5 text-[10px] font-bold text-white">{{ count }}</span>
        </span>
        {{ item.label }}
      </RouterLink>
    </div>
  </nav>
</template>
