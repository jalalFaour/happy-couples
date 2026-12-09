<script setup>
import { ref, onMounted } from 'vue';
import { RouterLink, RouterView, useRouter, useRoute } from 'vue-router';
import { useAdminStore } from '@/stores/admin.js';
import ThemeToggle from '@/components/ThemeToggle.vue';
import { strings } from '@/strings.js';

const router = useRouter();
const route = useRoute();
const admin = useAdminStore();
const ready = ref(false);

const nav = [
  { to: '/admin', label: strings.dashboard, exact: true },
  { to: '/admin/orders/new', label: strings.newOrder },
  { to: '/admin/orders', label: strings.orders },
  { to: '/admin/products', label: strings.products },
  { to: '/admin/categories', label: strings.categories },
  { to: '/admin/presets', label: strings.presets },
  { to: '/admin/banners', label: strings.banners },
  { to: '/admin/shipping', label: strings.shipping },
  { to: '/admin/settings', label: strings.settings }
];

function isActive(item) {
  if (item.exact) return route.path === item.to;
  return route.path.startsWith(item.to);
}

async function logout() {
  await admin.logout();
  router.replace('/admin/login');
}

onMounted(async () => {
  await admin.checkAuth();
  if (!admin.isLoggedIn) router.replace('/admin/login');
  ready.value = true;
});
</script>

<template>
  <div v-if="ready" class="min-h-screen bg-bg md:flex">
    <aside class="hidden w-60 shrink-0 border-e border-border bg-surface md:block md:min-h-screen">
      <div class="flex h-16 items-center justify-between border-b border-border px-4">
        <RouterLink to="/admin" class="text-lg font-bold text-text">{{ strings.storeName }}</RouterLink>
        <ThemeToggle />
      </div>
      <nav class="p-3">
        <RouterLink v-for="item in nav" :key="item.to" :to="item.to" class="mb-1 block rounded-xl px-3 py-2.5 text-sm font-medium" :class="isActive(item) ? 'bg-primary-soft text-primary-strong' : 'text-muted hover:bg-surface-2'">{{ item.label }}</RouterLink>
      </nav>
      <div class="p-3">
        <button class="w-full rounded-xl border border-border px-3 py-2.5 text-sm text-muted hover:text-danger" @click="logout">{{ strings.logout }}</button>
      </div>
    </aside>
    <div class="flex-1">
      <header class="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-surface px-4 md:hidden">
        <RouterLink to="/admin" class="font-bold text-text">{{ strings.storeName }}</RouterLink>
        <div class="flex items-center gap-2">
          <ThemeToggle />
          <button class="text-sm text-danger" @click="logout">{{ strings.logout }}</button>
        </div>
      </header>
      <main class="p-4 pb-28 md:p-6">
        <RouterView />
      </main>
    </div>
    <nav class="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <RouterLink v-for="item in nav.slice(0, 5)" :key="item.to" :to="item.to" class="flex flex-col items-center gap-0.5 py-2 text-[11px]" :class="isActive(item) ? 'text-primary-strong' : 'text-muted'">
        <span class="text-base">{{ item.label }}</span>
      </RouterLink>
    </nav>
  </div>
</template>
