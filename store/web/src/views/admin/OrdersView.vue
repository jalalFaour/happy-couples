<script setup>
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import { adminApi } from '@/api/admin.js';
import { strings } from '@/strings.js';

const items = ref([]);
const status = ref('');
const search = ref('');
const loading = ref(true);

const statusMap = { placed: strings.placed, shipped: strings.shipped, delivered_paid: strings.deliveredPaid, returned: strings.returned };
const statusColor = { placed: 'text-warning', shipped: 'text-primary-strong', delivered_paid: 'text-success', returned: 'text-danger' };

async function load() {
  loading.value = true;
  try {
    const res = await adminApi.orders({ status: status.value || undefined, search: search.value || undefined, page: 1 });
    items.value = res.items;
  } finally {
    loading.value = false;
  }
}

async function updateStatus(o, next) {
  if (next === 'returned' && !window.confirm(strings.confirmReturn)) return;
  await adminApi.updateOrderStatus(o._id, next, '');
  load();
}

const nextActions = {
  placed: [{ s: 'shipped', label: strings.markShipped }, { s: 'returned', label: strings.markReturned, danger: true }],
  shipped: [{ s: 'delivered_paid', label: strings.markDelivered }, { s: 'returned', label: strings.markReturned, danger: true }],
  delivered_paid: [{ s: 'returned', label: strings.markReturned, danger: true }],
  returned: []
};

onMounted(load);
</script>

<template>
  <div>
    <div class="mb-4 flex items-center justify-between gap-2">
      <h1 class="text-xl font-bold text-text">{{ strings.orders }}</h1>
      <RouterLink to="/admin/orders/new" class="rounded-full bg-primary-strong px-5 py-2.5 text-sm font-bold text-white press">{{ strings.newOrder }}</RouterLink>
    </div>
    <div class="mb-4 flex flex-wrap gap-2">
      <select v-model="status" class="rounded-full border border-border bg-surface px-3 py-2 text-sm text-text" @change="load">
        <option value="">الكل</option>
        <option value="placed">{{ strings.placed }}</option>
        <option value="shipped">{{ strings.shipped }}</option>
        <option value="delivered_paid">{{ strings.deliveredPaid }}</option>
        <option value="returned">{{ strings.returned }}</option>
      </select>
      <input v-model="search" class="flex-1 rounded-full border border-border bg-surface px-4 py-2 text-sm text-text" :placeholder="strings.search" @keyup.enter="load" />
      <button class="rounded-full border border-border bg-surface px-4 py-2 text-sm text-primary-strong" @click="load">{{ strings.search }}</button>
    </div>
    <div class="space-y-3">
      <div v-for="o in items" :key="o._id" class="rounded-card border border-border bg-surface p-4 shadow-card">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="font-bold text-text">#{{ o.orderNumber }} · {{ o.customerName }}</p>
            <p class="text-[13px] text-muted" dir="ltr">{{ o.customerPhone }}</p>
            <p class="tabular mt-1 text-sm font-bold text-text">{{ o.totalUSD ? `$${o.totalUSD.toFixed(2)}` : '' }}</p>
          </div>
          <div class="text-end">
            <span class="rounded-full bg-surface-2 px-3 py-1 text-sm font-medium" :class="statusColor[o.status]">{{ statusMap[o.status] }}</span>
            <div class="mt-2 flex flex-wrap justify-end gap-1">
              <button v-for="a in nextActions[o.status]" :key="a.s" class="rounded-full border px-3 py-1 text-[12px]" :class="a.danger ? 'border-danger text-danger' : 'border-primary text-primary-strong'" @click="updateStatus(o, a.s)">{{ a.label }}</button>
            </div>
          </div>
        </div>
      </div>
      <p v-if="!loading && !items.length" class="py-8 text-center text-muted">{{ strings.noOrders }}</p>
    </div>
  </div>
</template>
