<script setup>
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { srcset } from '@/utils/image.js';
import { strings } from '@/strings.js';
import { useCartStore } from '@/stores/cart.js';
import { useUiStore } from '@/stores/ui.js';
import { useAnalytics } from '@/composables/useAnalytics.js';

const props = defineProps({
  product: { type: Object, required: true }
});

const cart = useCartStore();
const ui = useUiStore();
const analytics = useAnalytics();

const selectedVariantId = ref(null);
const selectedSize = ref(null);
const adding = ref(false);

const soldOut = computed(() => props.product.totalStock === 0);
const variants = computed(() => props.product.variants || []);
const selectedVariant = computed(() => variants.value.find((v) => String(v._id) === String(selectedVariantId.value)));
const sizes = computed(() => selectedVariant.value?.sizes || []);

const available = computed(() => {
  if (!props.product) return 0;
  if (!props.product.hasVariants) return props.product.stock || 0;
  const s = sizes.value.find((s) => s.size === selectedSize.value);
  return s ? s.stock : 0;
});

const canAdd = computed(() => {
  if (adding.value || !props.product) return false;
  if (props.product.hasVariants) return Boolean(selectedVariantId.value && selectedSize.value && available.value > 0);
  return available.value > 0;
});

function variantSoldOut(v) {
  return (v.sizes || []).every((s) => s.stock === 0);
}

function selectColor(v) {
  if (variantSoldOut(v)) return;
  selectedVariantId.value = v._id;
}

watch(selectedVariantId, (id) => {
  const v = variants.value.find((x) => String(x._id) === String(id));
  const withStock = (v?.sizes || []).find((s) => s.stock > 0);
  selectedSize.value = v?.sizes?.length === 1 ? v.sizes[0].size : (withStock?.size || null);
});

function autoSelect() {
  if (!props.product?.hasVariants) return;
  const withStock = variants.value.find((v) => (v.sizes || []).some((s) => s.stock > 0));
  const selected = withStock || variants.value[0];
  if (selected) selectedVariantId.value = selected._id;
}

autoSelect();

async function addToCart() {
  if (!canAdd.value || adding.value) return;
  adding.value = true;
  try {
    await cart.addToCart({ productId: props.product.id, variantId: selectedVariantId.value, size: selectedSize.value, qty: 1 });
    analytics.trackAddToCart(props.product.id);
    ui.toast(strings.addedToCart, { action: { label: strings.viewCart, to: '/cart' } });
  } catch (err) {
    ui.toast(err.message || strings.errorGeneric);
  } finally {
    adding.value = false;
  }
}
</script>

<template>
  <div class="group animate-fade-up overflow-hidden rounded-card border border-border bg-surface shadow-card transition-shadow hover:shadow-hover">
    <RouterLink :to="`/p/${product.slug}`" class="block">
      <div class="relative aspect-[4/5] overflow-hidden rounded-img">
        <img v-if="product.image" :src="product.image" :srcset="srcset(product.image)" sizes="(max-width: 480px) 50vw, 25vw" :alt="product.name" :width="product.width || 480" :height="product.height || 600" class="h-full w-full rounded-img object-cover transition-transform duration-300 group-hover:scale-104" loading="lazy" decoding="async" />
        <div v-else class="skeleton h-full w-full rounded-img" />
        <div class="absolute start-2 top-2 flex flex-col gap-1">
          <span v-if="product.isBestSeller" class="rounded-full bg-primary-strong px-2 py-0.5 text-[11px] font-bold text-white">★ {{ strings.bestSellers }}</span>
          <span v-if="product.discount > 0" class="rounded-full bg-gold-accent px-2 py-0.5 text-[11px] font-bold text-white">-{{ product.discount }}%</span>
          <span v-if="soldOut" class="rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-medium text-white">{{ strings.outOfStock }}</span>
        </div>
      </div>
      <div class="p-3 pb-0">
        <h3 class="truncate-2 min-h-[2.6em] text-[15px] font-medium leading-snug text-text">{{ product.name }}</h3>
        <div class="mt-2 flex items-baseline gap-2">
          <span class="tabular text-[15px] font-bold text-text">{{ product.displayPrice }}</span>
          <span v-if="product.compareAtDisplayPrice" class="tabular text-[13px] text-muted line-through">{{ product.compareAtDisplayPrice }}</span>
        </div>
      </div>
    </RouterLink>
    <div class="p-3 pt-2">
      <div v-if="variants.length" class="mb-2 flex flex-wrap items-center gap-1.5">
        <button v-for="v in variants" :key="v._id" type="button" class="relative h-6 w-6 rounded-full border-2 transition" :class="String(v._id) === String(selectedVariantId) ? 'border-primary-strong ring-2 ring-primary ring-offset-2 ring-offset-surface' : 'border-border'" :style="{ backgroundColor: v.colorHex }" :aria-label="v.colorName" :title="v.colorName" @click="selectColor(v)">
          <svg v-if="variantSoldOut(v)" viewBox="0 0 100 100" class="absolute inset-0 h-full w-full text-danger" aria-hidden="true"><line x1="10" y1="10" x2="90" y2="90" stroke="currentColor" stroke-width="10" /></svg>
        </button>
      </div>
      <div v-if="sizes.length" class="mb-2 flex flex-wrap gap-1.5">
        <button v-for="s in sizes" :key="s.size" type="button" class="min-h-8 min-w-8 rounded-full border px-2.5 py-1 text-[12px] font-medium transition press" :class="s.stock === 0 ? 'cursor-not-allowed border-border bg-surface/50 text-muted line-through' : s.size === selectedSize ? 'border-primary-strong bg-primary-strong text-white' : 'border-border bg-surface text-text hover:bg-surface-2'" :disabled="s.stock === 0" @click="selectedSize = s.size">{{ s.size }}</button>
      </div>
      <button type="button" class="w-full rounded-full bg-primary-strong py-2 text-sm font-bold text-white transition press disabled:opacity-50" :disabled="!canAdd || adding" @click="addToCart">{{ strings.addToCart }}</button>
    </div>
  </div>
</template>
