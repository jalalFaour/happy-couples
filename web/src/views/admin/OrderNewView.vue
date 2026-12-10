<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { adminApi } from '@/api/admin.js';
import { strings } from '@/strings.js';

const router = useRouter();
const refInput = ref('');
const cart = ref(null);
const shippingCompanies = ref([]);
const form = ref({ customerName: '', customerPhone: '', shippingCompanyId: null, notes: '' });
const adjustments = ref({});
const error = ref('');
const loading = ref(false);

const sortedLines = computed(() => cart.value?.items || []);

function ensureDefaults() {
  for (const line of sortedLines.value) {
    if (adjustments.value[line._id] === undefined) adjustments.value[line._id] = line.qty;
  }
}

async function preview() {
  error.value = '';
  try {
    const res = await adminApi.previewCart(refInput.value);
    cart.value = res.cart;
    shippingCompanies.value = res.shippingCompanies;
    adjustments.value = {};
    ensureDefaults();
  } catch (err) {
    error.value = err.message;
  }
}

function removeLine(line) {
  adjustments.value[line._id] = 0;
}

async function confirm() {
  loading.value = true;
  error.value = '';
  try {
    const adjustmentsArr = Object.entries(adjustments.value).map(([itemId, qty]) => ({ itemId, qty: Number(qty) || 0 }));
    await adminApi.createOrder({
      ref: refInput.value,
      customerName: form.value.customerName,
      customerPhone: form.value.customerPhone,
      shippingCompanyId: form.value.shippingCompanyId,
      notes: form.value.notes,
      adjustments: adjustmentsArr
    });
    router.push('/admin/orders');
  } catch (err) {
    error.value = err.message;
    if (err.details?.problemLines?.length) {
      error.value += ': ' + err.details.problemLines.map((p) => `${p.productName} (${p.available})`).join('، ');
    }
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-2xl">
    <h1 class="mb-4 text-xl font-bold text-text">{{ strings.newOrder }}</h1>
    <div class="mb-4 flex gap-2">
      <input v-model="refInput" class="flex-1 rounded-[12px] border border-border bg-surface px-3 py-2.5 text-text" placeholder="رمز السلة أو الرابط" />
      <button class="rounded-full bg-primary-strong px-5 py-2.5 text-sm font-bold text-white press" @click="preview">{{ strings.view }}</button>
    </div>
    <p v-if="error" class="mb-3 text-sm text-danger">{{ error }}</p>
    <div v-if="cart" class="space-y-4">
      <div class="space-y-2">
        <div v-for="line in sortedLines" :key="line._id" class="rounded-card border border-border bg-surface p-3">
          <div class="flex items-center gap-3">
            <img v-if="line.imageUrl" :src="line.imageUrl" class="h-14 w-12 rounded-img object-cover" :alt="line.productName" />
            <div class="flex-1">
              <p class="font-medium text-text">{{ line.productName }}</p>
              <p class="text-[12px] text-muted">
                <template v-if="line.colorName">{{ line.colorName }}</template>
                <template v-if="line.size"> / {{ line.size }}</template>
              </p>
              <p v-if="line.exceedsStock" class="text-[12px] font-medium text-warning">{{ strings.availableOnly(line.available) }}</p>
              <p v-else-if="line.isUnavailable" class="text-[12px] font-medium text-danger">{{ strings.unavailable }}</p>
            </div>
            <input v-model="adjustments[line._id]" type="number" :min="0" :max="line.available || 0" class="w-20 rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
            <button class="text-danger" @click="removeLine(line)">✕</button>
          </div>
        </div>
      </div>
      <div class="rounded-card border border-border bg-surface p-4 shadow-card">
        <div class="mb-2 flex items-center justify-between">
          <span class="text-sm text-muted">{{ strings.total }}</span>
          <span class="tabular text-lg font-bold text-text">{{ cart.totalDisplay }}</span>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label class="text-sm text-muted">{{ strings.customerName }}</label>
            <input v-model="form.customerName" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
          </div>
          <div>
            <label class="text-sm text-muted">{{ strings.customerPhone }}</label>
            <input v-model="form.customerPhone" dir="ltr" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
          </div>
        </div>
        <div class="mt-3">
          <label class="text-sm text-muted">{{ strings.shippingCompany }}</label>
          <select v-model="form.shippingCompanyId" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text">
            <option :value="null">—</option>
            <option v-for="sc in shippingCompanies" :key="sc._id" :value="sc._id">{{ sc.name }}</option>
          </select>
        </div>
        <div class="mt-3">
          <label class="text-sm text-muted">{{ strings.notes }}</label>
          <textarea v-model="form.notes" rows="2" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
        </div>
        <button class="mt-4 w-full rounded-full bg-primary-strong py-3 text-sm font-bold text-white press disabled:opacity-50" :disabled="loading || !form.customerName || !form.customerPhone" @click="confirm">{{ strings.confirm }}</button>
      </div>
    </div>
  </div>
</template>
