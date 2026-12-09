<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { srcset } from '@/utils/image.js';
import { strings } from '@/strings.js';

const props = defineProps({
  product: { type: Object, required: true }
});

const soldOut = computed(() => props.product.totalStock === 0);
const colors = computed(() => (props.product.colors || []).slice(0, 4));
const extraColors = computed(() => Math.max(0, (props.product.colors?.length || 0) - 4));
</script>

<template>
  <RouterLink :to="`/p/${product.slug}`" class="group block animate-fade-up overflow-hidden rounded-card border border-border bg-surface shadow-card transition-shadow hover:shadow-hover">
    <div class="relative aspect-[4/5] overflow-hidden rounded-img">
      <img v-if="product.image" :src="product.image" :srcset="srcset(product.image)" sizes="(max-width: 480px) 50vw, 25vw" :alt="product.name" :width="product.width || 480" :height="product.height || 600" class="h-full w-full rounded-img object-cover transition-transform duration-300 group-hover:scale-104" loading="lazy" decoding="async" />
      <div v-else class="skeleton h-full w-full rounded-img" />
      <div class="absolute start-2 top-2 flex flex-col gap-1">
        <span v-if="product.discount > 0" class="rounded-full bg-gold-accent px-2 py-0.5 text-[12px] font-bold text-white">-{{ product.discount }}%</span>
        <span v-if="soldOut" class="rounded-full bg-black/50 px-2 py-0.5 text-[12px] font-medium text-white">{{ strings.outOfStock }}</span>
      </div>
    </div>
    <div class="p-3">
      <h3 class="truncate-2 min-h-[2.6em] text-[15px] font-medium leading-snug text-text">{{ product.name }}</h3>
      <div class="mt-2 flex items-baseline gap-2">
        <span class="tabular text-[15px] font-bold text-text">{{ product.displayPrice }}</span>
        <span v-if="product.compareAtDisplayPrice" class="tabular text-[13px] text-muted line-through">{{ product.compareAtDisplayPrice }}</span>
      </div>
      <div v-if="colors.length" class="mt-2 flex items-center gap-1">
        <span v-for="c in colors" :key="c.id" class="h-3 w-3 rounded-full border border-black/10" :style="{ backgroundColor: c.hex }" />
        <span v-if="extraColors > 0" class="text-[12px] text-muted">+{{ extraColors }}</span>
      </div>
    </div>
  </RouterLink>
</template>
