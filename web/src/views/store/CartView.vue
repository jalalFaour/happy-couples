<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import StoreHeader from '@/components/StoreHeader.vue';
import BottomNav from '@/components/BottomNav.vue';
import QuantityStepper from '@/components/QuantityStepper.vue';
import EmptyState from '@/components/EmptyState.vue';
import { useCartStore } from '@/stores/cart.js';
import { useUiStore } from '@/stores/ui.js';
import { storeApi } from '@/api/store.js';
import { strings } from '@/strings.js';

const route = useRoute();
const cart = useCartStore();
const ui = useUiStore();

const loading = ref(true);

const lines = computed(() => cart.items);
const totalDisplay = computed(() => cart.cart?.totalDisplay || '');
const editable = computed(() => cart.cart?.editable);
const hasBlockers = computed(() => cart.cart?.hasBlockers);
const itemCount = computed(() => cart.count || 0);

async function init() {
  loading.value = true;
  try {
    if (route.params.token) await cart.refresh(route.params.token);
    else if (cart.token) await cart.refresh();
  } catch {}
  loading.value = false;
}

async function updateQty(line, qty) {
  try {
    await cart.updateQty(line, qty);
  } catch (err) {
    ui.toast(err.message || strings.errorGeneric);
  }
}

async function remove(line) {
  try {
    await cart.removeItem(line._id);
    ui.toast('تمت الإزالة', { action: { label: strings.undo, onClick: () => cart.addToCart({ productId: line.productId, variantId: line.variantId, size: line.size, qty: line.qty }) } });
  } catch (err) {
    ui.toast(err.message || strings.errorGeneric);
  }
}

async function sendWhatsapp() {
  if (!cart.token || hasBlockers.value) return;
  try {
    const res = await storeApi.whatsapp(cart.token);
    window.open(res.url, '_blank', 'noopener');
  } catch (err) {
    ui.toast(err.message || strings.errorGeneric);
  }
}

onMounted(init);
</script>

<template>
  <div class="min-h-screen">
    <StoreHeader />
    <main class="px-4 pb-40 md:pb-16">
      <div class="mx-auto max-w-[760px]">
        <h1 class="py-4 text-xl font-bold text-text">{{ strings.cart }}</h1>
        <div v-if="loading" class="skeleton h-24 rounded-card" />
        <div v-else-if="!lines.length">
          <EmptyState :title="strings.noProductsHome" />
          <RouterLink to="/" class="mx-auto mt-4 block w-fit rounded-full bg-primary-strong px-6 py-3 text-sm font-bold text-white press">{{ strings.browseProducts }}</RouterLink>
        </div>
        <template v-else>
          <div v-if="!editable" class="mb-3 rounded-card border border-border bg-surface-2 px-4 py-3 text-sm text-muted">{{ strings.readOnlyNote }}</div>
          <div class="space-y-3">
            <div v-for="line in lines" :key="line._id" class="rounded-card border border-border bg-surface p-3 shadow-card">
              <div class="flex gap-3">
                <div class="h-24 w-20 shrink-0 overflow-hidden rounded-img bg-surface-2">
                  <img v-if="line.imageUrl" :src="line.imageUrl" :alt="line.productName" class="h-full w-full object-cover" loading="lazy" />
                </div>
                <div class="flex-1">
                  <div class="flex items-start justify-between gap-2">
                    <h3 class="text-[15px] font-bold text-text">{{ line.productName }}</h3>
                    <button v-if="editable" class="text-sm text-muted hover:text-danger" @click="remove(line)">✕</button>
                  </div>
                  <p class="mt-0.5 text-[13px] text-muted">
                    <template v-if="line.colorName">{{ strings.color }}: {{ line.colorName }}</template>
                    <template v-if="line.size"> · {{ strings.size }}: {{ line.size }}</template>
                  </p>
                  <p v-if="line.isUnavailable" class="mt-1 text-[13px] font-medium text-danger">{{ strings.unavailable }}</p>
                  <p v-else-if="line.exceedsStock" class="mt-1 text-[13px] font-medium text-warning">{{ strings.availableOnly(line.available) }}</p>
                  <p v-else-if="line.isOutOfStock" class="mt-1 text-[13px] font-medium text-danger">{{ strings.outOfStock }}</p>
                  <div class="mt-2 flex items-center justify-between">
                    <span v-if="line.lineTotalDisplay" class="tabular font-bold text-text">{{ line.lineTotalDisplay }}</span>
                    <QuantityStepper v-if="editable && !line.isUnavailable" :model-value="line.qty" :max="Math.max(line.qty, line.available || 1)" @update:model-value="(q) => updateQty(line, q)" />
                    <span v-else-if="!line.isUnavailable" class="text-sm text-muted">× {{ line.qty }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="sticky bottom-20 mt-6 rounded-card border border-border bg-surface p-4 shadow-hover md:static md:bottom-auto">
            <div class="flex items-center justify-between">
              <span class="text-sm text-muted">{{ strings.total }} ({{ itemCount }})</span>
              <span class="tabular text-xl font-bold text-text">{{ totalDisplay }}</span>
            </div>
            <button class="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-wa py-3.5 text-base font-bold text-white transition press disabled:opacity-50" :disabled="hasBlockers || itemCount === 0" @click="sendWhatsapp">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.588-5.955C.156 5.335 5.49 0 12.038 0a11.82 11.82 0 0 1 8.405 3.486 11.81 11.81 0 0 1 3.482 8.413c-.002 6.547-5.336 11.882-11.881 11.882a11.9 11.9 0 0 1-5.683-1.45L.057 24zm11.381-5.472c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.416-9.89-9.892-9.89-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 0 0 1.51 5.26l-.999 3.648 3.989-1.609zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.019-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.099-.198.05-.372-.025-.521-.074-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.413z" /></svg>
              {{ strings.sendWhatsapp }}
            </button>
            <p class="mt-2 text-center text-[12px] text-muted">{{ strings.whatsappHelper }}</p>
          </div>
        </template>
      </div>
    </main>
    <BottomNav />
  </div>
</template>
