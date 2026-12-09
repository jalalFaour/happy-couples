<script setup>
import { ref, onMounted } from 'vue';
import { adminApi } from '@/api/admin.js';
import { strings } from '@/strings.js';

const items = ref([]);
const form = ref({ name: '', phone: '', notes: '', isActive: true });

async function load() {
  const res = await adminApi.shipping();
  items.value = res.items;
}

async function save() {
  if (!form.value.name) return;
  await adminApi.createShipping(form.value);
  form.value = { name: '', phone: '', notes: '', isActive: true };
  load();
}

async function toggle(c) {
  await adminApi.updateShipping(c._id, { ...c, isActive: !c.isActive });
  load();
}

async function remove(c) {
  if (!window.confirm('حذف شركة الشحن؟')) return;
  await adminApi.deleteShipping(c._id);
  load();
}

onMounted(load);
</script>

<template>
  <div>
    <h1 class="mb-4 text-xl font-bold text-text">{{ strings.shipping }}</h1>
    <form class="mb-4 flex flex-wrap items-end gap-2 rounded-card border border-border bg-surface p-3" @submit.prevent="save">
      <div class="min-w-40 flex-1">
        <label class="text-sm text-muted">الاسم</label>
        <input v-model="form.name" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
      </div>
      <div class="min-w-40">
        <label class="text-sm text-muted">الهاتف</label>
        <input v-model="form.phone" dir="ltr" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
      </div>
      <div class="min-w-40">
        <label class="text-sm text-muted">{{ strings.notes }}</label>
        <input v-model="form.notes" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
      </div>
      <button class="rounded-full bg-primary-strong px-5 py-2.5 text-sm font-bold text-white press">{{ strings.create }}</button>
    </form>
    <div class="space-y-2">
      <div v-for="c in items" :key="c._id" class="flex items-center justify-between rounded-card border border-border bg-surface p-3">
        <div>
          <p class="font-medium text-text">{{ c.name }}</p>
          <p v-if="c.phone" class="text-[12px] text-muted" dir="ltr">{{ c.phone }}</p>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-[12px]" :class="c.isActive ? 'text-success' : 'text-muted'">{{ c.isActive ? strings.active : strings.inactive }}</span>
          <button class="text-sm text-primary-strong" @click="toggle(c)">{{ c.isActive ? 'تعطيل' : 'تفعيل' }}</button>
          <button class="text-sm text-danger" @click="remove(c)">{{ strings.delete }}</button>
        </div>
      </div>
    </div>
  </div>
</template>
