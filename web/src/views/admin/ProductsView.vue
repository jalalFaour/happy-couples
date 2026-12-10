<script setup>
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import { adminApi } from '@/api/admin.js';
import { strings } from '@/strings.js';

const items = ref([]);
const search = ref('');
const loading = ref(true);

let timer = null;
function onSearch() {
  clearTimeout(timer);
  timer = setTimeout(() => load(), 300);
}

async function load() {
  loading.value = true;
  try {
    const res = await adminApi.products({ search: search.value, page: 1, limit: 50 });
    items.value = res.items;
  } finally {
    loading.value = false;
  }
}

async function toggleActive(p) { await adminApi.patchActive(p._id, !p.isActive); load(); }
async function togglePin(p) { await adminApi.patchPin(p._id, !p.isPinnedBestSeller); load(); }
async function remove(p) {
  if (!window.confirm('حذف المنتج؟')) return;
  await adminApi.deleteProduct(p._id);
  load();
}

onMounted(load);
</script>

<template>
  <div>
    <div class="mb-4 flex items-center justify-between gap-2">
      <h1 class="text-xl font-bold text-text">{{ strings.products }}</h1>
      <RouterLink to="/admin/products/new" class="rounded-full bg-primary-strong px-5 py-2.5 text-sm font-bold text-white press">{{ strings.create }}</RouterLink>
    </div>
    <input v-model="search" class="mb-4 w-full rounded-[12px] border border-border bg-surface px-3 py-2.5 text-text" :placeholder="strings.search" @input="onSearch" />
    <div class="space-y-2">
      <div v-for="p in items" :key="p._id" class="flex items-center gap-3 rounded-card border border-border bg-surface p-3">
        <img v-if="p.images?.[0]?.url" :src="p.images[0].url" class="h-14 w-14 rounded-img object-cover" :alt="p.name" loading="lazy" />
        <div v-else class="h-14 w-14 rounded-img bg-surface-2" />
        <div class="min-w-0 flex-1">
          <RouterLink :to="`/p/${p.slug}`" class="truncate font-medium text-text hover:text-primary-strong">{{ p.name }}</RouterLink>
          <p class="text-[12px] text-muted">{{ strings.totalStock }}: <span class="font-bold">{{ p.totalStock }}</span></p>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <button class="text-[12px]" :class="p.isActive ? 'text-success' : 'text-muted'" @click="toggleActive(p)">{{ p.isActive ? strings.active : strings.inactive }}</button>
          <button class="text-[12px]" :class="p.isPinnedBestSeller ? 'text-gold-accent' : 'text-muted'" @click="togglePin(p)">{{ p.isPinnedBestSeller ? '★' : '☆' }}</button>
          <RouterLink :to="`/admin/products/${p._id}/edit`" class="text-sm text-primary-strong">{{ strings.edit }}</RouterLink>
          <button class="text-sm text-danger" @click="remove(p)">{{ strings.delete }}</button>
        </div>
      </div>
      <p v-if="!loading && !items.length" class="py-8 text-center text-muted">{{ strings.noProducts }}</p>
    </div>
  </div>
</template>
