<script setup>
import { ref, computed, onMounted } from 'vue';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'vue-chartjs';
import { adminApi } from '@/api/admin.js';
import { strings } from '@/strings.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const range = ref('7d');
const data = ref(null);
const loading = ref(true);

const totals = computed(() => data.value?.totals || {});
const series = computed(() => data.value?.series || []);

const chartData = computed(() => ({
  labels: series.value.map((s) => s.date.slice(5)),
  datasets: [
    { label: 'زيارات', data: series.value.map((s) => s.visits), borderColor: '#e58ba6', fill: false, tension: 0.3 },
    { label: 'مشاهدات', data: series.value.map((s) => s.productViews), borderColor: '#c9a27a', fill: false, tension: 0.3 }
  ]
}));
const chartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: true, rtl: true } } };

const statusLabels = { placed: strings.placed, shipped: strings.shipped, delivered_paid: strings.deliveredPaid, returned: strings.returned };

async function load() {
  loading.value = true;
  try {
    data.value = await adminApi.analytics(range.value);
  } finally {
    loading.value = false;
  }
}

function kpi() {
  return [
    { label: strings.visitsToday, value: totals.value.visits || 0 },
    { label: strings.uniqueVisitors, value: totals.value.uniqueVisitors || 0 },
    { label: strings.productViews, value: totals.value.productViews || 0 },
    { label: strings.addToCartMetric, value: totals.value.addToCart || 0 }
  ];
}

onMounted(load);
</script>

<template>
  <div>
    <div class="mb-4 flex items-center justify-between">
      <h1 class="text-xl font-bold text-text">{{ strings.dashboard }}</h1>
      <select v-model="range" class="rounded-full border border-border bg-surface px-3 py-1.5 text-sm text-text" @change="load">
        <option value="7d">7 أيام</option>
        <option value="30d">30 يوم</option>
        <option value="90d">90 يوم</option>
      </select>
    </div>
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div v-for="k in kpi()" :key="k.label" class="rounded-card border border-border bg-surface p-4 shadow-card">
        <p class="text-sm text-muted">{{ k.label }}</p>
        <p class="tabular mt-1 text-2xl font-bold text-text">{{ k.value }}</p>
      </div>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <div class="rounded-card border border-border bg-surface p-4 shadow-card">
        <h2 class="mb-2 font-bold text-text">مؤشرات الزيارات</h2>
        <div class="h-64">
          <Line v-if="series.length" :data="chartData" :options="chartOptions" />
          <p v-else class="pt-10 text-center text-muted">{{ strings.noData }}</p>
        </div>
      </div>
      <div class="rounded-card border border-border bg-surface p-4 shadow-card">
        <h2 class="mb-2 font-bold text-text">{{ strings.ordersByStatus }}</h2>
        <div v-if="(data?.ordersByStatus || []).length" class="space-y-2">
          <div v-for="o in data.ordersByStatus" :key="o._id" class="flex justify-between text-sm">
            <span class="text-muted">{{ statusLabels[o._id] || o._id }}</span>
            <span class="tabular font-bold text-text">{{ o.count }}</span>
          </div>
        </div>
        <p v-else class="text-sm text-muted">{{ strings.noOrders }}</p>
      </div>
    </div>
    <div class="mt-4 grid gap-4 md:grid-cols-2">
      <div v-for="block in [
        { title: strings.topViewed, list: data?.topViewed, key: 'views' },
        { title: strings.topAdded, list: data?.topAdded, key: 'addToCart' },
        { title: strings.topSold, list: data?.topSold, key: 'sold' }
      ]" :key="block.title" class="rounded-card border border-border bg-surface p-4 shadow-card">
        <h2 class="mb-2 font-bold text-text">{{ block.title }}</h2>
        <div v-if="(block.list || []).length" class="space-y-2">
          <div v-for="p in block.list" :key="p._id" class="flex justify-between text-sm">
            <span class="truncate text-text">{{ p.name }}</span>
            <span class="tabular text-muted">{{ p.stats?.[block.key] || 0 }}</span>
          </div>
        </div>
        <p v-else class="text-sm text-muted">{{ strings.noData }}</p>
      </div>
      <div class="rounded-card border border-border bg-surface p-4 shadow-card">
        <h2 class="mb-2 font-bold text-text">{{ strings.lowStockAlert }}</h2>
        <div v-if="(data?.lowStock || []).length" class="space-y-2">
          <div v-for="p in data.lowStock" :key="p._id" class="flex justify-between text-sm">
            <span class="truncate text-text">{{ p.name }}</span>
            <span class="tabular font-bold text-danger">{{ p.totalStock }}</span>
          </div>
        </div>
        <p v-else class="text-sm text-muted">{{ strings.noData }}</p>
      </div>
    </div>
  </div>
</template>
