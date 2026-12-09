<script setup>
import { ref, onMounted } from 'vue';
import { adminApi } from '@/api/admin.js';
import { strings } from '@/strings.js';

const tab = ref('colors');
const colors = ref([]);
const sizes = ref([]);
const colorForm = ref({ name: '', hex: '#E58BA6' });
const sizeForm = ref({ label: '', sortOrder: 0 });

async function load() {
  const [c, s] = await Promise.all([adminApi.colors(), adminApi.sizes()]);
  colors.value = c.items;
  sizes.value = s.items;
}

async function addColor() {
  if (!colorForm.value.name) return;
  await adminApi.createColor(colorForm.value);
  colorForm.value = { name: '', hex: '#E58BA6' };
  load();
}
async function removeColor(c) { await adminApi.deleteColor(c._id); load(); }
async function addSize() {
  if (!sizeForm.value.label) return;
  await adminApi.createSize(sizeForm.value);
  sizeForm.value = { label: '', sortOrder: 0 };
  load();
}
async function removeSize(s) { await adminApi.deleteSize(s._id); load(); }

onMounted(load);
</script>

<template>
  <div>
    <h1 class="mb-4 text-xl font-bold text-text">{{ strings.presets }}</h1>
    <div class="mb-4 flex gap-2">
      <button class="rounded-full px-4 py-2 text-sm font-medium" :class="tab === 'colors' ? 'bg-primary-soft text-primary-strong' : 'bg-surface text-muted border border-border'" @click="tab = 'colors'">{{ strings.colorName }}</button>
      <button class="rounded-full px-4 py-2 text-sm font-medium" :class="tab === 'sizes' ? 'bg-primary-soft text-primary-strong' : 'bg-surface text-muted border border-border'" @click="tab = 'sizes'">{{ strings.sizeLabel }}</button>
    </div>
    <div v-if="tab === 'colors'">
      <form class="mb-4 flex flex-wrap items-end gap-2 rounded-card border border-border bg-surface p-3" @submit.prevent="addColor">
        <div class="flex-1">
          <label class="text-sm text-muted">{{ strings.colorName }}</label>
          <input v-model="colorForm.name" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
        </div>
        <div>
          <label class="text-sm text-muted">{{ strings.colorHex }}</label>
          <input v-model="colorForm.hex" type="color" class="mt-1 h-10 w-16 rounded-[12px] border border-border bg-bg" />
        </div>
        <button class="rounded-full bg-primary-strong px-5 py-2.5 text-sm font-bold text-white press">{{ strings.create }}</button>
      </form>
      <div class="flex flex-wrap gap-2">
        <div v-for="c in colors" :key="c._id" class="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-2">
          <span class="h-5 w-5 rounded-full border border-black/10" :style="{ backgroundColor: c.hex }" />
          <span class="text-sm text-text">{{ c.name }}</span>
          <button class="text-danger" @click="removeColor(c)">✕</button>
        </div>
      </div>
      <p class="mt-3 text-[12px] text-muted">حذف الألوان آمن لأن المنتجات تحفظ نسخها من القيم.</p>
    </div>
    <div v-else>
      <form class="mb-4 flex flex-wrap items-end gap-2 rounded-card border border-border bg-surface p-3" @submit.prevent="addSize">
        <div class="flex-1">
          <label class="text-sm text-muted">{{ strings.sizeLabel }}</label>
          <input v-model="sizeForm.label" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
        </div>
        <button class="rounded-full bg-primary-strong px-5 py-2.5 text-sm font-bold text-white press">{{ strings.create }}</button>
      </form>
      <div class="flex flex-wrap gap-2">
        <div v-for="s in sizes" :key="s._id" class="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-2">
          <span class="text-sm text-text">{{ s.label }}</span>
          <button class="text-danger" @click="removeSize(s)">✕</button>
        </div>
      </div>
    </div>
  </div>
</template>
