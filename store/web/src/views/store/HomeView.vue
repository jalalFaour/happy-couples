<script setup>
import { ref, reactive, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import StoreHeader from '@/components/StoreHeader.vue';
import BottomNav from '@/components/BottomNav.vue';
import BannerCarousel from '@/components/BannerCarousel.vue';
import CategoryChips from '@/components/CategoryChips.vue';
import ProductGrid from '@/components/ProductGrid.vue';
import ProductCard from '@/components/ProductCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import { storeApi } from '@/api/store.js';
import { strings } from '@/strings.js';

const route = useRoute();
const router = useRouter();

const home = reactive({ banners: [], categories: [], bestSellers: [], settings: null });
const products = ref([]);
const page = ref(1);
const hasMore = ref(false);
const loading = ref(true);
const loadingMore = ref(false);
const error = ref(false);

const category = ref(route.query.category || '');
const sort = ref(route.query.sort || 'newest');
const inStock = ref(route.query.inStock === 'true');

const sortOptions = [
  { value: 'newest', label: strings.sortNewest },
  { value: 'price_asc', label: strings.sortPriceAsc },
  { value: 'price_desc', label: strings.sortPriceDesc },
  { value: 'bestselling', label: strings.sortBestSelling }
];

async function loadHome() {
  try {
    const res = await storeApi.home();
    home.banners = res.banners;
    home.categories = res.categories;
    home.bestSellers = res.bestSellers;
    home.settings = res.settings;
  } catch {
    error.value = true;
  }
}

async function loadProducts(reset = false) {
  if (reset) {
    page.value = 1;
    products.value = [];
    loading.value = true;
  }
  error.value = false;
  try {
    const res = await storeApi.products({ category: category.value || undefined, sort: sort.value, inStock: inStock.value || undefined, page: page.value, limit: 12 });
    if (reset) products.value = res.items;
    else products.value = products.value.concat(res.items);
    hasMore.value = res.hasMore;
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
    loadingMore.value = false;
  }
}

function loadMore() {
  if (!hasMore.value || loadingMore.value) return;
  loadingMore.value = true;
  page.value += 1;
  loadProducts(false);
}

function selectCategory(slug) {
  category.value = slug;
  const query = { ...route.query };
  if (slug) query.category = slug;
  else delete query.category;
  router.replace({ query });
  loadProducts(true);
}

function onSortChange(e) {
  sort.value = e.target.value;
  const query = { ...route.query, sort: e.target.value };
  router.replace({ query });
  loadProducts(true);
}

function toggleInStock() {
  inStock.value = !inStock.value;
  const query = { ...route.query };
  if (inStock.value) query.inStock = 'true';
  else delete query.inStock;
  router.replace({ query });
  loadProducts(true);
}

onMounted(async () => {
  await Promise.all([loadHome(), loadProducts(true)]);
});

watch(() => route.query.category, (v) => {
  if (v !== category.value) {
    category.value = v || '';
    loadProducts(true);
  }
});
</script>

<template>
  <div class="min-h-screen">
    <StoreHeader />
    <main class="px-4 pb-28 md:pb-16">
      <div class="mx-auto max-w-[1200px]">
        <section class="mt-4">
          <BannerCarousel :items="home.banners" />
        </section>
        <CategoryChips :categories="home.categories" :model-value="category" @select="selectCategory" />
        <div class="flex items-center justify-between gap-2 py-3">
          <select :value="sort" class="rounded-full border border-border bg-surface px-4 py-2 text-sm text-text" @change="onSortChange">
            <option v-for="o in sortOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
          <label class="flex cursor-pointer items-center gap-2 text-sm text-muted">
            <input type="checkbox" :checked="inStock" class="h-4 w-4 accent-[var(--primary-strong)]" @change="toggleInStock" />
            {{ strings.inStockOnly }}
          </label>
        </div>
        <section v-if="home.bestSellers.length" class="mb-6">
          <h2 class="mb-3 text-lg font-bold text-text">{{ strings.bestSellers }}</h2>
          <div class="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            <div v-for="p in home.bestSellers" :key="p.id" class="w-40 shrink-0">
              <ProductCard :product="p" />
            </div>
          </div>
        </section>
        <div v-if="error && products.length === 0" class="py-16 text-center">
          <EmptyState :title="strings.errorGeneric" />
          <button class="mt-4 rounded-full bg-primary-strong px-6 py-2.5 text-sm font-bold text-white press" @click="loadProducts(true)">{{ strings.retry }}</button>
        </div>
        <section v-else class="mb-8">
          <ProductGrid :items="products" :loading="loading" :has-more="hasMore" :loading-more="loadingMore" @load-more="loadMore" />
        </section>
      </div>
    </main>
    <BottomNav />
  </div>
</template>
