<script setup>
import { ref, computed, onMounted } from 'vue';
import { adminApi } from '@/api/admin.js';
import { useAdminStore } from '@/stores/admin.js';
import { strings } from '@/strings.js';

const admin = useAdminStore();
const settings = ref(null);
const form = ref({});
const saved = ref(false);
const pw = ref({ currentPassword: '', newPassword: '' });

const preview = computed(() => {
  const rate = Number(form.value.usdToSypRate) || 1;
  const syp = Math.round(rate / 500) * 500;
  return form.value.displayCurrency === 'USD' ? '$1.00' : `${syp.toLocaleString('en-US')} ل.س`;
});

async function load() {
  const res = await adminApi.settings();
  settings.value = res.settings;
  form.value = { ...res.settings };
}

async function save() {
  await adminApi.updateSettings(form.value);
  saved.value = true;
  setTimeout(() => (saved.value = false), 2000);
}

async function changePassword() {
  if (!pw.value.currentPassword || !pw.value.newPassword) return;
  await admin.changePassword(pw.value);
  pw.value = { currentPassword: '', newPassword: '' };
  window.alert('تم تغيير كلمة المرور');
}

onMounted(load);
</script>

<template>
  <div class="max-w-xl">
    <h1 class="mb-4 text-xl font-bold text-text">{{ strings.settings }}</h1>
    <div v-if="settings" class="space-y-4 rounded-card border border-border bg-surface p-4 shadow-card">
      <div>
        <label class="text-sm text-muted">{{ strings.usdToSypRate }}</label>
        <input v-model="form.usdToSypRate" type="number" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
      </div>
      <div>
        <label class="text-sm text-muted">{{ strings.displayCurrency }}</label>
        <div class="mt-2 flex gap-2">
          <button class="rounded-full px-4 py-2 text-sm" :class="form.displayCurrency === 'SYP' ? 'bg-primary-strong text-white' : 'bg-surface border border-border text-text'" @click="form.displayCurrency = 'SYP'">SYP</button>
          <button class="rounded-full px-4 py-2 text-sm" :class="form.displayCurrency === 'USD' ? 'bg-primary-strong text-white' : 'bg-surface border border-border text-text'" @click="form.displayCurrency = 'USD'">USD</button>
        </div>
        <p class="mt-1 text-[12px] text-muted">مثال على السعر: {{ preview }}</p>
      </div>
      <div>
        <label class="text-sm text-muted">{{ strings.whatsappNumber }}</label>
        <input v-model="form.whatsappNumber" dir="ltr" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
      </div>
      <div>
        <label class="text-sm text-muted">{{ strings.storeNameLabel }}</label>
        <input v-model="form.storeName" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
      </div>
      <div>
        <label class="text-sm text-muted">{{ strings.bestSellerMode }}</label>
        <div class="mt-2 flex gap-2">
          <button class="rounded-full px-4 py-2 text-sm" :class="form.bestSellerMode === 'auto' ? 'bg-primary-strong text-white' : 'bg-surface border border-border text-text'" @click="form.bestSellerMode = 'auto'">{{ strings.auto }}</button>
          <button class="rounded-full px-4 py-2 text-sm" :class="form.bestSellerMode === 'manual' ? 'bg-primary-strong text-white' : 'bg-surface border border-border text-text'" @click="form.bestSellerMode = 'manual'">{{ strings.manual }}</button>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="text-sm text-muted">{{ strings.bestSellerLimit }}</label>
          <input v-model="form.bestSellerLimit" type="number" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
        </div>
        <div>
          <label class="text-sm text-muted">{{ strings.cartExpiryDays }}</label>
          <input v-model="form.cartExpiryDays" type="number" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
        </div>
      </div>
      <button class="rounded-full bg-primary-strong px-6 py-2.5 text-sm font-bold text-white press" @click="save">{{ saved ? 'تم الحفظ' : strings.save }}</button>
    </div>
    <div class="mt-6 space-y-3 rounded-card border border-border bg-surface p-4 shadow-card">
      <h2 class="font-bold text-text">{{ strings.changePassword }}</h2>
      <input v-model="pw.currentPassword" type="password" placeholder="كلمة المرور الحالية" class="w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
      <input v-model="pw.newPassword" type="password" placeholder="كلمة المرور الجديدة" class="w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
      <button class="rounded-full bg-primary-strong px-6 py-2.5 text-sm font-bold text-white press" @click="changePassword">{{ strings.save }}</button>
    </div>
  </div>
</template>
