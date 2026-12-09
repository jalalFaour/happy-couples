<script setup>
import { ref, onMounted } from 'vue';
import { adminApi } from '@/api/admin.js';
import { strings } from '@/strings.js';

const items = ref([]);
const form = ref({ name: '', sortOrder: 0, isActive: true });
const editingId = ref(null);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const res = await adminApi.categories();
    items.value = res.items;
  } finally {
    loading.value = false;
  }
}

async function save() {
  if (!form.value.name) return;
  if (editingId.value) await adminApi.updateCategory(editingId.value, form.value);
  else await adminApi.createCategory(form.value);
  resetForm();
  load();
}

function edit(c) {
  editingId.value = c._id;
  form.value = { name: c.name, sortOrder: c.sortOrder, isActive: c.isActive };
}

async function remove(c) {
  if (!window.confirm('حذف القسم؟')) return;
  await adminApi.deleteCategory(c._id);
  load();
}

function resetForm() {
  editingId.value = null;
  form.value = { name: '', sortOrder: 0, isActive: true };
}

onMounted(load);
</script>

<template>
  <div>
    <h1 class="mb-4 text-xl font-bold text-text">{{ strings.categories }}</h1>
    <form class="mb-4 flex flex-wrap items-end gap-2 rounded-card border border-border bg-surface p-3" @submit.prevent="save">
      <div class="flex-1">
        <label class="text-sm text-muted">الاسم</label>
        <input v-model="form.name" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
      </div>
      <div>
        <label class="text-sm text-muted">{{ strings.sortOrder }}</label>
        <input v-model="form.sortOrder" type="number" class="mt-1 w-24 rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
      </div>
      <label class="flex items-center gap-1 pb-2 text-sm text-muted">
        <input v-model="form.isActive" type="checkbox" class="h-4 w-4 accent-[var(--primary-strong)]" /> {{ strings.active }}
      </label>
      <button class="rounded-full bg-primary-strong px-5 py-2.5 text-sm font-bold text-white press">{{ editingId ? strings.save : strings.create }}</button>
      <button v-if="editingId" type="button" class="text-sm text-muted" @click="resetForm">{{ strings.cancel }}</button>
    </form>
    <div class="space-y-2">
      <div v-for="c in items" :key="c._id" class="flex items-center justify-between rounded-card border border-border bg-surface p-3">
        <div>
          <p class="font-medium text-text">{{ c.name }}</p>
          <p class="text-[12px] text-muted" dir="ltr">/{{ c.slug }}</p>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-[12px]" :class="c.isActive ? 'text-success' : 'text-muted'">{{ c.isActive ? strings.active : strings.inactive }}</span>
          <button class="text-sm text-primary-strong" @click="edit(c)">{{ strings.edit }}</button>
          <button class="text-sm text-danger" @click="remove(c)">{{ strings.delete }}</button>
        </div>
      </div>
    </div>
  </div>
</template>
