<script setup>
import { ref, onMounted } from 'vue';
import ImageUploader from '@/components/admin/ImageUploader.vue';
import { adminApi } from '@/api/admin.js';
import { strings } from '@/strings.js';

const items = ref([]);
const form = ref(emptyForm());
const editingId = ref(null);

function emptyForm() {
  return { image: { publicId: '', url: '', width: 0, height: 0 }, alt: '', linkPath: '/', sortOrder: 0, isActive: true, startsAt: null, endsAt: null };
}

async function load() {
  const res = await adminApi.banners();
  items.value = res.items;
}

function imageValue() {
  return form.value.image?.url ? [form.value.image] : [];
}
function setImage(arr) {
  form.value.image = arr[0] || { publicId: '', url: '', width: 0, height: 0 };
}

async function save() {
  const body = { ...form.value };
  body.image = form.value.image || { publicId: '', url: '', width: 0, height: 0 };
  if (editingId.value) await adminApi.updateBanner(editingId.value, body);
  else await adminApi.createBanner(body);
  resetForm();
  load();
}

function edit(b) {
  editingId.value = b._id;
  form.value = { ...b };
}
async function remove(b) {
  if (!window.confirm('حذف البانر؟')) return;
  await adminApi.deleteBanner(b._id);
  load();
}
function resetForm() {
  editingId.value = null;
  form.value = emptyForm();
}
function move(b, dir) {
  const idx = items.value.findIndex((x) => x._id === b._id);
  const target = idx + dir;
  if (target < 0 || target >= items.value.length) return;
  const itemsArr = [...items.value];
  [itemsArr[idx], itemsArr[target]] = [itemsArr[target], itemsArr[idx]];
  items.value = itemsArr;
}
async function saveOrder() {
  await adminApi.reorderBanners(items.value.map((x) => x._id));
  load();
}

onMounted(load);
</script>

<template>
  <div>
    <h1 class="mb-4 text-xl font-bold text-text">{{ strings.banners }}</h1>
    <form class="mb-4 space-y-3 rounded-card border border-border bg-surface p-4" @submit.prevent="save">
      <div>
        <label class="mb-1 block text-sm text-muted">{{ strings.upload }}</label>
        <ImageUploader :model-value="imageValue()" :multiple="false" entity-type="banner" @update:model-value="setImage" />
      </div>
      <div class="grid gap-3 sm:grid-cols-2">
        <div>
          <label class="text-sm text-muted">{{ strings.linkPath }}</label>
          <input v-model="form.linkPath" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
        </div>
        <div>
          <label class="text-sm text-muted">{{ strings.alt }}</label>
          <input v-model="form.alt" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
        </div>
      </div>
      <label class="flex items-center gap-2 text-sm text-muted">
        <input v-model="form.isActive" type="checkbox" class="h-4 w-4 accent-[var(--primary-strong)]" /> {{ strings.active }}
      </label>
      <button class="rounded-full bg-primary-strong px-6 py-2.5 text-sm font-bold text-white press">{{ editingId ? strings.save : strings.create }}</button>
      <button v-if="editingId" type="button" class="text-sm text-muted" @click="resetForm">{{ strings.cancel }}</button>
    </form>
    <div class="space-y-2">
      <div v-for="b in items" :key="b._id" class="flex items-center gap-3 rounded-card border border-border bg-surface p-3">
        <img v-if="b.image?.url" :src="b.image.url" class="h-14 w-20 rounded-img object-cover" :alt="b.alt" />
        <div class="flex-1">
          <p class="text-sm font-medium text-text">{{ b.alt || b.linkPath }}</p>
          <p class="text-[12px] text-muted" dir="ltr">{{ b.linkPath }}</p>
        </div>
        <div class="flex items-center gap-1">
          <button class="p-1 text-muted" @click="move(b, -1)">↑</button>
          <button class="p-1 text-muted" @click="move(b, 1)">↓</button>
          <button class="text-sm text-primary-strong" @click="edit(b)">{{ strings.edit }}</button>
          <button class="text-sm text-danger" @click="remove(b)">{{ strings.delete }}</button>
        </div>
      </div>
    </div>
    <button class="mt-4 rounded-full border border-border bg-surface px-6 py-2.5 text-sm font-medium text-primary-strong" @click="saveOrder">{{ strings.reorder }}</button>
  </div>
</template>
