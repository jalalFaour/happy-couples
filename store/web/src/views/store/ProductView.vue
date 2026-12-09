<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import StoreHeader from '@/components/StoreHeader.vue';
import BottomNav from '@/components/BottomNav.vue';
import ProductGallery from '@/components/ProductGallery.vue';
import ColorSwatches from '@/components/ColorSwatches.vue';
import SizePills from '@/components/SizePills.vue';
import QuantityStepper from '@/components/QuantityStepper.vue';
import EmptyState from '@/components/EmptyState.vue';
import SkeletonCard from '@/components/SkeletonCard.vue';
import { storeApi } from '@/api/store.js';
import { useCartStore } from '@/stores/cart.js';
import { useUiStore } from '@/stores/ui.js';
import { useAnalytics } from '@/composables/useAnalytics.js';
import { strings } from '@/strings.js';

const route = useRoute();
const cart = useCartStore();
const ui = useUiStore();
const analytics = useAnalytics();

const product = ref(null);
const loading = ref(true);
const error = ref(false);
const selectedVariantId = ref(null);
const selectedSize = ref(null);
const qty = ref(1);
const showDesc = ref(false);
const adding = ref(false);

const hasVariants = computed(() => product.value?.hasVariants);
const selectedVariant = computed(() => product.value?.variants?.find((v) => String(v._id) === String(selectedVariantId.value)));
const sizes = computed(() => selectedVariant.value?.sizes || []);
const galleryImages = computed(() => {
  const v = selectedVariant.value;
  if (v?.images?.length) return v.images;
  return product.value?.images || [];
});
const available = computed(() => {
  if (!product.value) return 0;
  if (!product.value.hasVariants) return product.value.stock || 0;
  const s = selectedVariant.value?.sizes?.find((s) => s.size === selectedSize.value);
  return s ? s.stock : 0;
});
const lowStock = computed(() => available.value > 0 && available.value <= 3);
const canAdd = computed(() => {
  if (!product.value) return false;
  if (product.value.hasVariants) return Boolean(selectedVariantId.value && selectedSize.value && available.value > 0);
  return available.value > 0;
});

function autoSelect() {
  if (!product.value?.hasVariants) return;
  const withStock = product.value.variants.find((v) => (v.sizes || []).some((s) => s.stock > 0));
  const v = withStock || product.value.variants[0];
  if (v) selectedVariantId.value = v._id;
}

watch(selectedVariantId, (id) => {
  const v = product.value?.variants?.find((x) => String(x._id) === String(id));
  selectedSize.value = v?.sizes?.length === 1 ? v.sizes[0].size : null;
});

async function load() {
  loading.value = true;
  error.value = false;
  try {
    const res = await storeApi.product(route.params.slug);
    product.value = res;
    document.title = `${res.name} — هابي كوبلز`;
    autoSelect();
    analytics.trackProductView(res._id);
  } catch {
    error.value = true;
  } finally {
    loading.value = false;
  }
}

async function addToCart() {
  if (!canAdd.value || adding.value) return;
  adding.value = true;
  try {
    await cart.addToCart({ productId: product.value._id, variantId: selectedVariantId.value, size: selectedSize.value, qty: qty.value });
    analytics.trackAddToCart(product.value._id);
    ui.toast(strings.addedToCart, { action: { label: strings.viewCart, to: '/cart' } });
  } catch (err) {
    ui.toast(err.message || strings.errorGeneric);
  } finally {
    adding.value = false;
  }
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.origin + `/p/${product.value.slug}`);
    ui.toast(strings.copied);
  } catch {
    ui.toast(strings.errorGeneric);
  }
}

onMounted(load);
</script>

<template>
  <div class="min-h-screen">
    <StoreHeader />
    <main class="px-4 pb-40 md:pb-16">
      <div class="mx-auto max-w-[1000px]">
        <div v-if="loading"><SkeletonCard /></div>
        <div v-else-if="error || !product" class="py-16 text-center">
          <EmptyState :title="strings.errorGeneric" />
          <button class="mt-4 rounded-full bg-primary-strong px-6 py-2.5 text-sm font-bold text-white press" @click="load">{{ strings.retry }}</button>
        </div>
        <div v-else class="grid gap-6 md:grid-cols-2 md:gap-10">
          <ProductGallery :images="galleryImages" :alt="product.name" />
          <div>
            <h1 class="text-2xl font-bold leading-relaxed text-text">{{ product.name }}</h1>
            <RouterLink v-if="product.category" :to="`/?category=${product.category.slug}`" class="mt-1 inline-block text-sm text-primary-strong">{{ product.category.name }}</RouterLink>
            <div class="mt-3 flex flex-wrap items-baseline gap-3">
              <span class="tabular text-2xl font-bold text-text">{{ product.displayPrice }}</span>
              <span v-if="product.compareAtDisplayPrice" class="tabular text-base text-muted line-through">{{ product.compareAtDisplayPrice }}</span>
              <span v-if="product.discount > 0" class="rounded-full bg-gold-accent px-2.5 py-0.5 text-sm font-bold text-white">-{{ product.discount }}%</span>
            </div>
            <p v-if="lowStock" class="mt-2 text-sm font-medium text-warning">{{ strings.lowStock(available) }}</p>
            <div v-if="hasVariants" class="mt-6 space-y-5">
              <ColorSwatches :variants="product.variants" :model-value="selectedVariantId" @update:model-value="selectedVariantId = $event" />
              <div v-if="selectedVariantId">
                <div class="mb-2 text-sm text-muted">{{ strings.size }}</div>
                <SizePills :sizes="sizes" :model-value="selectedSize" @update:model-value="selectedSize = $event" />
              </div>
            </div>
            <div class="mt-6 flex items-center gap-4">
              <span class="text-sm text-muted">{{ strings.quantity }}</span>
              <QuantityStepper v-model="qty" :max="Math.max(1, available)" @max-reached="ui.toast(strings.availableOnly(available))" />
            </div>
            <div class="mt-6 border-t border-border pt-4">
              <button class="flex w-full items-center justify-between text-sm font-bold text-text" @click="showDesc = !showDesc">
                {{ showDesc ? 'إخفاء الوصف' : 'عرض الوصف' }}
                <span>{{ showDesc ? '−' : '+' }}</span>
              </button>
              <p v-if="showDesc" class="mt-3 whitespace-pre-line text-sm leading-loose text-text">{{ product.description }}</p>
            </div>
            <ul class="mt-6 space-y-2 text-sm text-muted">
              <li class="flex items-center gap-2">✅ {{ strings.paymentOnDelivery }}</li>
              <li class="flex items-center gap-2">💬 {{ strings.whatsappContact }}</li>
            </ul>
            <button class="mt-4 text-sm text-primary-strong underline" @click="copyLink">{{ strings.copyProductLink }}</button>
          </div>
        </div>
        <div class="mt-8 hidden md:block">
          <button class="w-full rounded-full bg-primary-strong py-3.5 text-base font-bold text-white transition press disabled:opacity-50" :disabled="!canAdd || adding" @click="addToCart">{{ strings.addToCart }}</button>
        </div>
      </div>
    </main>
    <div class="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] md:hidden">
      <div class="mx-auto flex max-w-[1000px] items-center gap-3">
        <div class="flex-1"><span class="tabular text-lg font-bold text-text">{{ product?.displayPrice }}</span></div>
        <button class="flex-1 rounded-full bg-primary-strong py-3 text-center text-sm font-bold text-white transition press disabled:opacity-50" :disabled="!canAdd || adding" @click="addToCart">{{ strings.addToCart }}</button>
      </div>
    </div>
    <BottomNav />
  </div>
</template>
